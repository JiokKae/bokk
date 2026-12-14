import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	CREATE_API_TOKEN,
	ME,
	MY_API_TOKENS,
	REVOKE_API_TOKEN,
} from "../constants/querys";
import McpTokens from "../routers/manage/McpTokens";

const mockUseQuery = vi.fn();
const mockCreateToken = vi.fn();
const mockRevokeToken = vi.fn();
let createMutationOptions = null;

vi.mock("@apollo/client", async () => {
	const actual = await vi.importActual("@apollo/client");
	return {
		...actual,
		useQuery: (...args) => mockUseQuery(...args),
		useMutation: (doc, options) => {
			if (doc === CREATE_API_TOKEN) {
				createMutationOptions = options;
				return [mockCreateToken, { loading: false }];
			}
			if (doc === REVOKE_API_TOKEN) {
				return [mockRevokeToken, { loading: false }];
			}
			return [vi.fn(), { loading: false }];
		},
	};
});

describe("McpTokens Page", () => {
	beforeEach(() => {
		mockUseQuery.mockReset();
		mockCreateToken.mockReset();
		mockRevokeToken.mockReset();
		createMutationOptions = null;
	});

	it("redirects unauthenticated users to /signin/", () => {
		mockUseQuery.mockImplementation((doc) => {
			if (doc === ME) {
				return { data: { me: null }, loading: false };
			}
			return { data: null, loading: false };
		});

		render(
			<MemoryRouter initialEntries={["/manage/mcp/"]}>
				<Routes>
					<Route path="/manage/mcp/" element={<McpTokens />} />
					<Route path="/signin/" element={<div>로그인 페이지</div>} />
				</Routes>
			</MemoryRouter>
		);

		expect(screen.getByText("로그인 페이지")).toBeInTheDocument();
	});

	it("renders token list, issues a new token with one-time plain text alert, switches guide tabs, and revokes token", () => {
		mockUseQuery.mockImplementation((doc) => {
			if (doc === ME) {
				return {
					data: { me: { id: "tester", name: "테스터" } },
					loading: false,
				};
			}
			if (doc === MY_API_TOKENS) {
				return {
					data: {
						myApiTokens: [
							{
								id: 7,
								name: "집 데스크톱",
								tokenPrefix: "bokk_pat_a1b2",
								lastUsedAt: "2026-12-14 23:30:00",
								expiresAt: null,
								createdAt: "2026-12-14 22:00:00",
								isExpired: false,
							},
						],
					},
					loading: false,
				};
			}
			return { data: null, loading: false };
		});

		render(
			<MemoryRouter initialEntries={["/manage/mcp/"]}>
				<McpTokens />
			</MemoryRouter>
		);

		expect(screen.getByText("MCP / API 토큰 관리")).toBeInTheDocument();
		expect(screen.getByText("활성 1 / 10")).toBeInTheDocument();
		expect(screen.getByText("집 데스크톱")).toBeInTheDocument();
		expect(screen.getByText(/bokk_pat_a1b2/)).toBeInTheDocument();

		// Issue new token with 90-day expiry
		fireEvent.change(screen.getByLabelText("토큰 별칭"), {
			target: { value: "Antigravity 노트북" },
		});
		fireEvent.change(screen.getByLabelText("토큰 유효기간"), {
			target: { value: "90" },
		});
		fireEvent.click(screen.getByRole("button", { name: "토큰 발급" }));

		expect(mockCreateToken).toHaveBeenCalledWith({
			variables: {
				name: "Antigravity 노트북",
				expiresInDays: 90,
			},
		});

		// Simulate mutation completion with one-time plainTextToken
		const issuedSecret =
			"bokk_pat_0123456789abcdef0123456789abcdef0123456789abcdef";
		act(() => {
			createMutationOptions.onCompleted({
				createApiToken: {
					token: {
						id: 8,
						name: "Antigravity 노트북",
						tokenPrefix: "bokk_pat_0123",
						lastUsedAt: null,
						expiresAt: "2027-03-14 23:00:00",
						createdAt: "2026-12-14 23:00:00",
						isExpired: false,
					},
					plainTextToken: issuedSecret,
				},
			});
		});

		// Re-render happens via React state update; wrap assertion check
		expect(screen.getByTestId("issued-plain-token")).toHaveTextContent(
			issuedSecret
		);

		// Guide snippet switches tabs and reflects the newly issued secret
		fireEvent.click(
			screen.getByRole("button", { name: "Claude Code (CLI)" })
		);
		expect(
			screen.getByText(new RegExp(`claude mcp add --transport http bokk`))
		).toBeInTheDocument();

		// Revoke existing token
		const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
		fireEvent.click(screen.getByRole("button", { name: "폐기" }));
		expect(confirmSpy).toHaveBeenCalled();
		expect(mockRevokeToken).toHaveBeenCalledWith({ variables: { id: 7 } });
		confirmSpy.mockRestore();
	});
});
