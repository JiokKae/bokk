import { useMutation, useQuery } from "@apollo/client";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
	Check,
	Copy,
	KeyRound,
	Plus,
	ShieldAlert,
	Terminal,
	Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getMcpEndpointUri } from "../../client";
import {
	CREATE_API_TOKEN,
	ME,
	MY_API_TOKENS,
	REVOKE_API_TOKEN,
} from "../../constants/querys";

const MAX_ACTIVE_TOKENS = 10;

const EXPIRY_OPTIONS = [
	{ label: "무기한", value: "" },
	{ label: "30일", value: "30" },
	{ label: "90일", value: "90" },
	{ label: "1년 (365일)", value: "365" },
];

const CLIENT_GUIDE_TABS = [
	{ id: "json", label: "Antigravity / Cursor (JSON)" },
	{ id: "claude", label: "Claude Code (CLI)" },
	{ id: "curl", label: "cURL 연결 확인" },
];

function buildClientSnippet(tabId, endpointUrl, tokenValue) {
	const token = tokenValue || "<발급받은_BOKK_PAT_토큰>";

	if (tabId === "claude") {
		return `claude mcp add --transport http bokk "${endpointUrl}" \\
  --header "Authorization: Bearer ${token}"`;
	}

	if (tabId === "curl") {
		return `curl -X POST "${endpointUrl}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${token}" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;
	}

	return JSON.stringify(
		{
			mcpServers: {
				bokk: {
					serverUrl: endpointUrl,
					headers: {
						Authorization: `Bearer ${token}`,
					},
				},
			},
		},
		null,
		2
	);
}

export default function McpTokens() {
	const navigate = useNavigate();
	const endpointUrl = useMemo(() => getMcpEndpointUri(), []);

	const { data: meData, loading: meLoading } = useQuery(ME);
	const { data: tokensData, loading: tokensLoading } = useQuery(MY_API_TOKENS, {
		skip: !meData?.me,
		fetchPolicy: "cache-and-network",
	});

	const [tokenName, setTokenName] = useState("");
	const [expiresInDays, setExpiresInDays] = useState("");
	const [newlyIssued, setNewlyIssued] = useState(null);
	const [errorMessage, setErrorMessage] = useState("");
	const [activeGuideTab, setActiveGuideTab] = useState("json");
	const [copiedKey, setCopiedKey] = useState("");

	useEffect(() => {
		if (!meLoading && !meData?.me) {
			navigate("/signin/");
		}
	}, [meData, meLoading, navigate]);

	const [createApiToken, { loading: creating }] = useMutation(
		CREATE_API_TOKEN,
		{
			refetchQueries: [{ query: MY_API_TOKENS }],
			onCompleted: ({ createApiToken: payload }) => {
				if (payload?.plainTextToken) {
					setNewlyIssued({
						name: payload.token?.name || tokenName.trim(),
						plainTextToken: payload.plainTextToken,
					});
					setTokenName("");
					setErrorMessage("");
				}
			},
			onError: (err) => {
				setErrorMessage(
					err?.message || "API 토큰 발급 중 오류가 발생했습니다."
				);
			},
		}
	);

	const [revokeApiToken, { loading: revoking }] = useMutation(
		REVOKE_API_TOKEN,
		{
			refetchQueries: [{ query: MY_API_TOKENS }],
			onError: () => {
				alert("토큰을 폐기하는 중 오류가 발생했습니다.");
			},
		}
	);

	if (!meLoading && !meData?.me) {
		return null;
	}

	const tokens = tokensData?.myApiTokens || [];
	const activeTokenCount = tokens.filter((t) => !t.isExpired).length;

	const copyToClipboard = async (key, text) => {
		try {
			await navigator.clipboard.writeText(text);
			setCopiedKey(key);
			setTimeout(() => {
				setCopiedKey((prev) => (prev === key ? "" : prev));
			}, 2000);
		} catch (_) {
			alert("클립보드 복사에 실패했습니다. 직접 드래그하여 복사해 주세요.");
		}
	};

	const handleCreateSubmit = (e) => {
		e.preventDefault();
		const trimmed = tokenName.trim();
		if (!trimmed) {
			setErrorMessage("토큰 별칭을 입력해 주세요.");
			return;
		}
		setErrorMessage("");
		createApiToken({
			variables: {
				name: trimmed,
				expiresInDays: expiresInDays ? Number(expiresInDays) : null,
			},
		});
	};

	const handleRevoke = (token) => {
		if (
			window.confirm(
				`'${token.name}' (${token.tokenPrefix}...) 토큰을 즉시 폐기하시겠습니까?\n폐기 후에는 이 토큰을 사용하는 모든 MCP 클라이언트의 연결이 해제됩니다.`
			) === false
		) {
			return;
		}
		revokeApiToken({ variables: { id: token.id } });
	};

	const guideSnippet = buildClientSnippet(
		activeGuideTab,
		endpointUrl,
		newlyIssued?.plainTextToken
	);

	return (
		<div className="flex flex-col gap-5">
			{/* 상단 헤더 */}
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2.5">
					<h4 className="m-0 text-xl font-bold text-zinc-900">
						MCP / API 토큰 관리
					</h4>
					<Badge variant="secondary">
						활성 {activeTokenCount} / {MAX_ACTIVE_TOKENS}
					</Badge>
				</div>
				<div className="flex flex-wrap items-center gap-1.5">
					<Badge variant="subtle">웹링크 관리</Badge>
					<Badge variant="subtle">유튜브·플레이리스트 관리</Badge>
					<Badge variant="subtle">게시판 조회 전용</Badge>
				</div>
			</div>

			{/* 엔드포인트 정보 카드 */}
			<div className="rounded-xl border-[1px] border-solid border-zinc-200 bg-white p-4">
				<div className="mb-1.5 flex items-center justify-between gap-2">
					<span className="text-sm font-semibold text-zinc-800">
						원격 Streamable HTTP 엔드포인트
					</span>
					<span className="text-xs text-zinc-500">
						별도 로컬 패키지 설치 없이 URL과 Bearer 토큰으로 연결됩니다.
					</span>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<code className="flex-1 overflow-x-auto rounded-lg border-[1px] border-solid border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-800">
						{endpointUrl}
					</code>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => copyToClipboard("endpoint", endpointUrl)}
					>
						{copiedKey === "endpoint" ? (
							<>
								<Check className="mr-1.5 size-3.5 text-emerald-600" />
								복사됨
							</>
						) : (
							<>
								<Copy className="mr-1.5 size-3.5" />
								URL 복사
							</>
						)}
					</Button>
				</div>
			</div>

			{/* 새 토큰 발급 폼 */}
			<form
				onSubmit={handleCreateSubmit}
				className="rounded-xl border-[1px] border-solid border-zinc-200 bg-white p-4"
			>
				<div className="mb-3 flex items-center gap-2">
					<KeyRound className="size-4 text-zinc-700" />
					<h5 className="m-0 text-base font-bold text-zinc-900">
						새 개인용 API 토큰 발급
					</h5>
				</div>

				<div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
					<Input
						type="text"
						value={tokenName}
						onChange={(e) => setTokenName(e.target.value)}
						placeholder="토큰 별칭 (예: Antigravity 집 PC, Claude Code)"
						maxLength={50}
						aria-label="토큰 별칭"
						className="sm:flex-1"
					/>
					<select
						aria-label="토큰 유효기간"
						value={expiresInDays}
						onChange={(e) => setExpiresInDays(e.target.value)}
						className="h-9 rounded-md border-[1px] border-solid border-zinc-200 bg-white px-3 text-sm text-zinc-800 focus:border-zinc-400 focus:outline-none"
					>
						{EXPIRY_OPTIONS.map((opt) => (
							<option key={opt.label} value={opt.value}>
								유효기간: {opt.label}
							</option>
						))}
					</select>
					<Button
						type="submit"
						size="sm"
						disabled={
							creating ||
							!tokenName.trim() ||
							activeTokenCount >= MAX_ACTIVE_TOKENS
						}
						className="h-9 shrink-0 px-4"
					>
						<Plus className="mr-1.5 size-4" />
						{creating ? "발급 중..." : "토큰 발급"}
					</Button>
				</div>

				{errorMessage && (
					<p className="mt-2 mb-0 text-xs font-medium text-red-600">
						{errorMessage}
					</p>
				)}
			</form>

			{/* 발급 직후 1회성 원문 노출 알림 */}
			{newlyIssued && (
				<div
					role="alert"
					className="rounded-xl border-[1px] border-solid border-amber-300 bg-amber-50/90 p-4"
				>
					<div className="mb-2 flex items-start gap-2">
						<ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-700" />
						<div className="text-sm text-amber-950">
							<strong>
								&lsquo;{newlyIssued.name}&rsquo; 토큰이 발급되었습니다.
							</strong>
							<p className="mt-0.5 mb-0 text-xs text-amber-800">
								서버에는 암호화된 해시만 저장되므로 이 페이지를 벗어나면 토큰 원문을
								다시 확인할 수 없습니다. 지금 바로 복사해 두세요.
							</p>
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<code
							data-testid="issued-plain-token"
							className="flex-1 overflow-x-auto rounded-lg border-[1px] border-solid border-amber-300 bg-white px-3 py-2 font-mono text-xs font-semibold text-zinc-900 select-all"
						>
							{newlyIssued.plainTextToken}
						</code>
						<Button
							type="button"
							size="sm"
							onClick={() =>
								copyToClipboard("plainToken", newlyIssued.plainTextToken)
							}
						>
							{copiedKey === "plainToken" ? (
								<>
									<Check className="mr-1.5 size-3.5" />
									토큰 복사됨
								</>
							) : (
								<>
									<Copy className="mr-1.5 size-3.5" />
									토큰 복사
								</>
							)}
						</Button>
					</div>
				</div>
			)}

			{/* 발급된 토큰 목록 */}
			<div className="overflow-hidden rounded-xl border-[1px] border-solid border-zinc-200 bg-white">
				<div className="border-0 border-b border-solid border-zinc-100 px-4 py-3">
					<h5 className="m-0 text-base font-bold text-zinc-900">
						발급된 토큰 목록
					</h5>
				</div>

				{tokensLoading && tokens.length === 0 ? (
					<div className="py-10 text-center text-sm text-zinc-500">
						토큰 목록을 불러오는 중...
					</div>
				) : tokens.length === 0 ? (
					<div className="py-12 text-center text-zinc-500">
						<p className="m-0 text-sm">
							아직 발급된 개인용 API 토큰이 없습니다.
						</p>
					</div>
				) : (
					<ul className="m-0 list-none p-0">
						{tokens.map((token, index) => (
							<li
								key={token.id}
								className={cn(
									"flex flex-wrap items-center justify-between gap-3 px-4 py-3",
									index !== 0 &&
										"border-0 border-t border-solid border-zinc-100"
								)}
							>
								<div className="min-w-0 flex-1">
									<div className="flex flex-wrap items-center gap-2">
										<span className="font-semibold text-zinc-900">
											{token.name}
										</span>
										<code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-zinc-600">
											{token.tokenPrefix}••••••••
										</code>
										{token.isExpired ? (
											<Badge
												variant="outline"
												className="border-red-200 bg-red-50 text-red-700"
											>
												만료됨
											</Badge>
										) : (
											<Badge
												variant="outline"
												className="border-emerald-200 bg-emerald-50 text-emerald-700"
											>
												활성
											</Badge>
										)}
									</div>
									<div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-zinc-500">
										<span>발급: {token.createdAt}</span>
										<span>
											만료: {token.expiresAt ? token.expiresAt : "무기한"}
										</span>
										<span>
											최근 사용:{" "}
											{token.lastUsedAt ? token.lastUsedAt : "사용 기록 없음"}
										</span>
									</div>
								</div>

								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={revoking}
									onClick={() => handleRevoke(token)}
									className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
								>
									<Trash2 className="mr-1.5 size-3.5" />
									폐기
								</Button>
							</li>
						))}
					</ul>
				)}
			</div>

			{/* 클라이언트 연동 가이드 */}
			<div className="rounded-xl border-[1px] border-solid border-zinc-200 bg-white p-4">
				<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
					<div className="flex items-center gap-2">
						<Terminal className="size-4 text-zinc-700" />
						<h5 className="m-0 text-base font-bold text-zinc-900">
							MCP 클라이언트 빠른 연결 설정
						</h5>
					</div>
					<div className="flex flex-wrap gap-1.5">
						{CLIENT_GUIDE_TABS.map((tab) => (
							<Button
								key={tab.id}
								type="button"
								size="sm"
								variant={activeGuideTab === tab.id ? "default" : "outline"}
								onClick={() => setActiveGuideTab(tab.id)}
							>
								{tab.label}
							</Button>
						))}
					</div>
				</div>

				<div className="relative">
					<pre className="m-0 overflow-x-auto rounded-lg border-[1px] border-solid border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-100">
						<code>{guideSnippet}</code>
					</pre>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						onClick={() => copyToClipboard("snippet", guideSnippet)}
						className="mt-2"
					>
						{copiedKey === "snippet" ? (
							<>
								<Check className="mr-1.5 size-3.5 text-emerald-600" />
								설정 복사됨
							</>
						) : (
							<>
								<Copy className="mr-1.5 size-3.5" />
								설정 코드 복사
							</>
						)}
					</Button>
				</div>
			</div>
		</div>
	);
}
