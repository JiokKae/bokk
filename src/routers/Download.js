import { useQuery } from "@apollo/client";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FolderLock } from "lucide-react";
import FileShareModal from "../components/Download/FileShareModal";
import DownloadCard from "../components/DownloadCard";
import { FILES, ME } from "../constants/querys";

export default function Download() {
	const navigate = useNavigate();
	const [activeFileId, setActiveFileId] = useState(null);

	const { data: meData, loading: meLoading } = useQuery(ME);
	const { data, loading: filesLoading } = useQuery(FILES, {
		skip: !meData?.me,
		fetchPolicy: "cache-and-network",
	});

	useEffect(() => {
		if (!meLoading && !meData?.me) {
			navigate("/signin/");
		}
	}, [meData, meLoading, navigate]);

	const files = data?.files || [];
	const activeFile =
		activeFileId != null
			? files.find((item) => item.id === activeFileId) || null
			: null;

	if (meLoading || (filesLoading && files.length === 0)) {
		return (
			<div className="py-12 text-center text-sm text-zinc-500">
				다운로드 목록을 불러오는 중...
			</div>
		);
	}

	if (files.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-2 rounded-xl border-[1px] border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
				<FolderLock className="size-8 text-zinc-400" />
				<div className="text-sm font-semibold text-zinc-800">
					접근 가능한 다운로드 파일이 없습니다.
				</div>
				<div className="text-xs text-zinc-500">
					업로더가 본인에게 공유한 파일만 이곳에 표시됩니다.
				</div>
			</div>
		);
	}

	return (
		<>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{files.map((file) => (
					<DownloadCard
						key={file.id ?? file.url}
						file={file}
						onManage={(target) => setActiveFileId(target.id)}
					/>
				))}
			</div>
			<FileShareModal
				show={Boolean(activeFile)}
				file={activeFile}
				onHide={() => setActiveFileId(null)}
			/>
		</>
	);
}
