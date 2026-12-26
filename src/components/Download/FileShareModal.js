import { useLazyQuery, useMutation } from "@apollo/client";
import { useEffect, useState } from "react";
import {
	AlertCircle,
	Loader2,
	Lock,
	Plus,
	Search,
	Users,
	X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	ADD_FILE_SHARE,
	FILES,
	REMOVE_FILE_SHARE,
	SEARCH_USERS_FOR_FILE_SHARE,
} from "../../constants/querys";

export default function FileShareModal({ show, onHide, file }) {
	const [shareKeyword, setShareKeyword] = useState("");
	const [errorMessage, setErrorMessage] = useState("");

	const [
		searchShareUsers,
		{ data: shareSearchData, previousData, loading: shareSearching },
	] = useLazyQuery(SEARCH_USERS_FOR_FILE_SHARE, {
		fetchPolicy: "network-only",
	});

	const [addFileShare, { loading: addingShare }] = useMutation(ADD_FILE_SHARE, {
		refetchQueries: [{ query: FILES }],
		onCompleted: () => {
			setShareKeyword("");
			setErrorMessage("");
		},
		onError: (err) => {
			setErrorMessage(err?.message || "공유 유저 추가에 실패했습니다.");
		},
	});

	const [removeFileShare, { loading: removingShare }] = useMutation(
		REMOVE_FILE_SHARE,
		{
			refetchQueries: [{ query: FILES }],
			onCompleted: () => {
				setErrorMessage("");
			},
			onError: (err) => {
				setErrorMessage(err?.message || "공유 해제에 실패했습니다.");
			},
		}
	);

	useEffect(() => {
		if (!show) {
			setShareKeyword("");
			setErrorMessage("");
		}
	}, [show, file?.id]);

	useEffect(() => {
		if (!show || !file?.canManageShare) return;
		const trimmed = shareKeyword.trim();
		if (!trimmed) return;
		const timer = setTimeout(() => {
			searchShareUsers({ variables: { keyword: trimmed } });
		}, 200);
		return () => clearTimeout(timer);
	}, [shareKeyword, show, file?.canManageShare, searchShareUsers]);

	if (!file || !file.canManageShare) {
		return null;
	}

	const sharedUsers = file.sharedUsers || [];
	const sharedUserNames = new Set(sharedUsers.map((u) => u.name));
	const trimmedShareKeyword = shareKeyword.trim();
	const effectiveSearchData = shareSearchData ?? previousData;
	const shareResults = trimmedShareKeyword
		? effectiveSearchData?.searchUsersForFileShare || []
		: [];
	const showInitialLoading = shareSearching && !effectiveSearchData;

	const handleAddShare = (targetNickname) => {
		const target = (targetNickname ?? shareKeyword).trim();
		if (!target) return;
		setErrorMessage("");
		addFileShare({
			variables: {
				fileId: file.id,
				targetNickname: target,
			},
		});
	};

	const handleRemoveShare = (targetNickname) => {
		setErrorMessage("");
		removeFileShare({
			variables: {
				fileId: file.id,
				targetNickname,
			},
		});
	};

	return (
		<Dialog
			open={Boolean(show)}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) onHide?.();
			}}
		>
			<DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
				<DialogHeader className="rounded-t-xl border-0 border-b border-solid border-zinc-200 bg-white px-5 py-3.5">
					<div className="flex items-center gap-2.5 pr-6">
						<span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-bokk-subtle text-bokk-dark">
							<Users className="size-4" />
						</span>
						<div className="min-w-0">
							<DialogTitle className="truncate text-lg font-bold text-zinc-900">
								{file.name}
							</DialogTitle>
							<DialogDescription className="text-xs text-zinc-500">
								닉네임으로 공유할 유저를 추가하거나 해제합니다.
							</DialogDescription>
						</div>
					</div>
				</DialogHeader>

				<div className="flex h-[380px] max-h-[68vh] flex-col bg-white px-5 py-4">
					{errorMessage && (
						<div
							role="alert"
							className="mb-3 flex shrink-0 items-center gap-2 rounded-lg border-[1px] border-solid border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
						>
							<AlertCircle className="size-4 shrink-0" />
							<span>{errorMessage}</span>
						</div>
					)}

					<div className="relative z-10 shrink-0">
						<div className="mb-1.5 flex items-center justify-between">
							<span className="text-sm font-semibold text-zinc-900">
								공유 대상 유저 추가
							</span>
							<span className="text-xs text-zinc-500">닉네임 검색</span>
						</div>
						<form
							onSubmit={(e) => {
								e.preventDefault();
								handleAddShare();
							}}
							className="flex items-center gap-2"
						>
							<div className="relative flex-1">
								<Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
								<Input
									aria-label="공유할 유저 검색"
									placeholder="닉네임으로 검색/입력"
									value={shareKeyword}
									onChange={(e) => setShareKeyword(e.target.value)}
									className="h-9 pr-8 pl-8 text-sm"
									disabled={addingShare}
								/>
								{shareSearching ? (
									<Loader2
										aria-label="검색 중"
										className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 animate-spin text-bokk-dark"
									/>
								) : shareKeyword ? (
									<button
										type="button"
										aria-label="검색어 지우기"
										onClick={() => setShareKeyword("")}
										className="absolute top-1/2 right-1.5 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
									>
										<X className="size-3.5" />
									</button>
								) : null}
							</div>
							<Button
								type="submit"
								size="sm"
								className="h-9 shrink-0 px-3"
								disabled={addingShare || !trimmedShareKeyword}
							>
								<Plus className="size-3.5" />
								<span>{addingShare ? "추가 중..." : "추가"}</span>
							</Button>
						</form>

						{trimmedShareKeyword && (
							<div className="absolute top-full right-0 left-0 z-20 mt-1.5 max-h-48 overflow-y-auto rounded-xl border-[1px] border-solid border-zinc-200 bg-white shadow-lg">
								{showInitialLoading ? (
									<div className="px-3.5 py-3 text-xs text-zinc-500">
										검색 중...
									</div>
								) : shareResults.length === 0 ? (
									<div className="px-3.5 py-3 text-xs text-zinc-500">
										{shareSearching
											? "검색 중..."
											: "검색 결과가 없습니다. 정확한 닉네임으로 추가해 보세요."}
									</div>
								) : (
									shareResults.map((user, idx) => {
										const isAlreadyShared = sharedUserNames.has(user.name);
										const isUploader = user.name === file.uploader?.name;
										return (
											<div
												key={user.name}
												className={`flex items-center justify-between gap-2 px-3.5 py-2 text-sm transition-colors hover:bg-zinc-50 ${
													idx !== 0
														? "border-0 border-t border-solid border-zinc-100"
														: ""
												}`}
											>
												<div className="min-w-0 truncate">
													<span className="font-medium text-zinc-900">
														{user.name}
													</span>
												</div>
												{isUploader ? (
													<Badge variant="secondary">업로더</Badge>
												) : isAlreadyShared ? (
													<Badge variant="subtle">공유 중</Badge>
												) : (
													<Button
														type="button"
														size="sm"
														className="h-7 px-2.5 text-xs"
														disabled={addingShare}
														onClick={() => handleAddShare(user.name)}
													>
														+ 공유
													</Button>
												)}
											</div>
										);
									})
								)}
							</div>
						)}
					</div>

					<div className="mt-4 flex min-h-0 flex-1 flex-col">
						<div className="mb-1.5 flex shrink-0 items-center gap-2">
							<span className="text-sm font-semibold text-zinc-900">
								현재 공유된 유저
							</span>
							<Badge variant={sharedUsers.length > 0 ? "subtle" : "secondary"}>
								{sharedUsers.length}명
							</Badge>
						</div>

						{sharedUsers.length === 0 ? (
							<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border-[1px] border-dashed border-zinc-300 bg-zinc-50/70 px-4 text-center text-xs text-zinc-500">
								<Lock className="size-4 text-zinc-400" />
								<span>
									현재 공유된 유저가 없습니다. 업로더 본인만 볼 수 있습니다.
								</span>
							</div>
						) : (
							<div className="min-h-0 flex-1 overflow-y-auto rounded-xl border-[1px] border-solid border-zinc-200 bg-white">
								{sharedUsers.map((user, idx) => (
									<div
										key={user.name}
										className={`flex items-center justify-between gap-2 px-3.5 py-2.5 ${
											idx !== 0
												? "border-0 border-t border-solid border-zinc-100"
												: ""
										}`}
									>
										<div className="min-w-0 truncate text-sm">
											<span className="font-medium text-zinc-900">
												{user.name}
											</span>
										</div>
										<button
											type="button"
											aria-label={`${user.name} 공유 해제`}
											disabled={removingShare}
											onClick={() => handleRemoveShare(user.name)}
											className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
										>
											<X className="size-3.5" />
											<span>공유 해제</span>
										</button>
									</div>
								))}
							</div>
						)}
					</div>
				</div>

				<DialogFooter className="rounded-b-xl border-0 border-t border-solid border-zinc-200 bg-zinc-100/80 px-5 py-3">
					<Button variant="outline" size="sm" onClick={onHide}>
						닫기
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
