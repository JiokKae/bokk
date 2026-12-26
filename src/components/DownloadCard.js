import { Lock, Users } from "lucide-react";
import { getDownloadFileUri } from "../client";
import styles from "./DownloadCard.module.css";

function formatSize(bytes, decimals = 2) {
	if (!Number.isFinite(bytes) || bytes <= 0) {
		return "0.00B";
	}
	const units = ["B", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
	const factor = Math.min(
		Math.floor(Math.log(bytes) / Math.log(1024)),
		units.length - 1
	);

	return `${(bytes / Math.pow(1024, factor)).toFixed(decimals)}${
		units[factor]
	}`;
}

export default function DownloadCard({ file, href, date, size, onManage }) {
	const resolvedHref =
		file?.id != null ? getDownloadFileUri(file.id) : file?.url || href;
	const resolvedDate = file?.date ?? date;
	const resolvedSize = parseInt(file?.size ?? size, 10) || 0;
	const filename =
		file?.name ||
		(resolvedHref ? resolvedHref.match(/[^/]*$/)?.[0] : "") ||
		resolvedHref;
	const uploaderName = file?.uploader?.name || "-";
	const sharedCount = file?.sharedUsers?.length || 0;
	const canManageShare = Boolean(file?.canManageShare);

	return (
		<div className="flex flex-col justify-between rounded-xl border border-solid border-zinc-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm">
			<div className="mb-3 flex items-start justify-between gap-2">
				<a
					href={resolvedHref}
					download={filename}
					className="min-w-0 flex-1 text-bokk-dark no-underline hover:underline"
				>
					<h5
						className={`m-0 text-base font-bold ${styles.singleLine}`}
						title={filename}
					>
						{filename}
					</h5>
				</a>

				{canManageShare && (
					<button
						type="button"
						onClick={() => onManage?.(file)}
						className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border-[1px] border-solid border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-bokk-border hover:bg-bokk-subtle hover:text-bokk-dark"
					>
						{sharedCount > 0 ? (
							<Users className="size-3.5" />
						) : (
							<Lock className="size-3.5" />
						)}
						<span>
							{sharedCount > 0 ? `공유 ${sharedCount}명` : "공유 설정"}
						</span>
					</button>
				)}
			</div>

			<div className="grid grid-cols-3 gap-2 border-0 border-t border-solid border-zinc-100 pt-2.5 text-center">
				<div className="min-w-0">
					<div className="text-[11px] text-zinc-500">업로더</div>
					<div
						className={`truncate text-sm text-zinc-800 ${styles.bold}`}
						title={uploaderName}
					>
						{uploaderName}
					</div>
				</div>
				<div className="min-w-0">
					<div className="text-[11px] text-zinc-500">업로드된 날짜</div>
					<div className={`text-sm text-zinc-800 ${styles.bold}`}>
						{resolvedDate}
					</div>
				</div>
				<div className="min-w-0">
					<div className="text-[11px] text-zinc-500">파일 크기</div>
					<div className={`text-sm text-zinc-800 ${styles.bold}`}>
						{formatSize(resolvedSize)}
					</div>
				</div>
			</div>
		</div>
	);
}
