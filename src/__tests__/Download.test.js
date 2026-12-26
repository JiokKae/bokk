import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	ADD_FILE_SHARE,
	FILES,
	ME,
	REMOVE_FILE_SHARE,
	SEARCH_USERS_FOR_FILE_SHARE,
} from "../constants/querys";
import Download from "../routers/Download";

const mockUseQuery = vi.fn();
const mockSearchUsers = vi.fn();
const mockAddShare = vi.fn();
const mockRemoveShare = vi.fn();

let searchData = null;

vi.mock("@apollo/client", async () => {
	const actual = await vi.importActual("@apollo/client");
	return {
		...actual,
		useQuery: (...args) => mockUseQuery(...args),
		useLazyQuery: (doc) => {
			if (doc === SEARCH_USERS_FOR_FILE_SHARE) {
				return [mockSearchUsers, { data: searchData, loading: false }];
			}
			return [vi.fn(), { data: null, loading: false }];
		},
		useMutation: (doc) => {
			if (doc === ADD_FILE_SHARE) {
				return [mockAddShare, { loading: false }];
			}
			if (doc === REMOVE_FILE_SHARE) {
				return [mockRemoveShare, { loading: false }];
			}
			return [vi.fn(), { loading: false }];
		},
	};
});

describe("Download Page & FileShareModal", () => {
	beforeEach(() => {
		mockUseQuery.mockReset();
		mockSearchUsers.mockReset();
		mockAddShare.mockReset();
		mockRemoveShare.mockReset();
		searchData = null;
	});

	it("redirects unauthenticated users to /signin/", () => {
		mockUseQuery.mockImplementation((doc) => {
			if (doc === ME) {
				return { data: { me: null }, loading: false };
			}
			return { data: null, loading: false };
		});

		render(
			<MemoryRouter initialEntries={["/download/"]}>
				<Routes>
					<Route path="/download/" element={<Download />} />
					<Route path="/signin/" element={<div>로그인 페이지</div>} />
				</Routes>
			</MemoryRouter>
		);

		expect(screen.getByText("로그인 페이지")).toBeInTheDocument();
	});

	it("renders empty state when user has no accessible files", () => {
		mockUseQuery.mockImplementation((doc) => {
			if (doc === ME) {
				return {
					data: { me: { id: "guest1", name: "게스트" } },
					loading: false,
				};
			}
			if (doc === FILES) {
				return { data: { files: [] }, loading: false };
			}
			return { data: null, loading: false };
		});

		render(
			<MemoryRouter initialEntries={["/download/"]}>
				<Download />
			</MemoryRouter>
		);

		expect(
			screen.getByText("접근 가능한 다운로드 파일이 없습니다.")
		).toBeInTheDocument();
	});

	it("renders shared file metadata and authenticated download link without manage button for recipient", () => {
		mockUseQuery.mockImplementation((doc) => {
			if (doc === ME) {
				return {
					data: { me: { id: "tester", name: "테스터" } },
					loading: false,
				};
			}
			if (doc === FILES) {
				return {
					data: {
						files: [
							{
								id: 12,
								name: "CustomMagic.zip",
								url: "http://localhost/api/download.php?id=12",
								date: "2026-12-20",
								size: String(2 * 1024 * 1024),
								uploader: { name: "볶음밥" },
								sharedUsers: [],
								canManageShare: false,
							},
						],
					},
					loading: false,
				};
			}
			return { data: null, loading: false };
		});

		render(
			<MemoryRouter initialEntries={["/download/"]}>
				<Download />
			</MemoryRouter>
		);

		const link = screen.getByRole("link", { name: "CustomMagic.zip" });
		expect(link.getAttribute("href")).toMatch(/\/api\/download\.php\?id=12$/);
		expect(screen.getByText("볶음밥")).toBeInTheDocument();
		expect(screen.getByText("2026-12-20")).toBeInTheDocument();
		expect(screen.getByText("2.00MB")).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: /공유 설정|공유 \d+명/ })
		).not.toBeInTheDocument();
	});

	it("allows uploader to search, add, and remove shared users by nickname only", () => {
		vi.useFakeTimers();
		searchData = {
			searchUsersForFileShare: [{ name: "지옥개" }, { name: "하루우라" }],
		};

		mockUseQuery.mockImplementation((doc) => {
			if (doc === ME) {
				return {
					data: { me: { id: "bokk125", name: "볶음밥" } },
					loading: false,
				};
			}
			if (doc === FILES) {
				return {
					data: {
						files: [
							{
								id: 12,
								name: "CustomMagic.zip",
								url: "http://localhost/api/download.php?id=12",
								date: "2026-12-20",
								size: "1048576",
								uploader: { name: "볶음밥" },
								sharedUsers: [{ name: "테스터" }],
								canManageShare: true,
							},
						],
					},
					loading: false,
				};
			}
			return { data: null, loading: false };
		});

		render(
			<MemoryRouter initialEntries={["/download/"]}>
				<Download />
			</MemoryRouter>
		);

		fireEvent.click(screen.getByRole("button", { name: "공유 1명" }));
		expect(screen.getByText("테스터")).toBeInTheDocument();
		expect(screen.queryByText(/\(bokk125\)/)).not.toBeInTheDocument();

		const shareInput = screen.getByLabelText("공유할 유저 검색");
		fireEvent.change(shareInput, { target: { value: "지옥개" } });
		act(() => {
			vi.advanceTimersByTime(250);
		});
		expect(mockSearchUsers).toHaveBeenCalledWith({
			variables: { keyword: "지옥개" },
		});

		fireEvent.click(screen.getAllByRole("button", { name: "+ 공유" })[0]);
		expect(mockAddShare).toHaveBeenCalledWith({
			variables: { fileId: 12, targetNickname: "지옥개" },
		});

		fireEvent.click(screen.getByRole("button", { name: "테스터 공유 해제" }));
		expect(mockRemoveShare).toHaveBeenCalledWith({
			variables: { fileId: 12, targetNickname: "테스터" },
		});

		vi.useRealTimers();
	});
});
