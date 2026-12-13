import { Tool } from "@/lib/components/tool"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { useFilterStore } from "../store"

export function FilterToolbar() {
	const t = useT()
	const index = useScanSession((state) => state.index)
	const single = useScanSession((state) => state.pages.length < 2)
	const capture = useFilterStore((state) => state.capture)
	const rotate = useFilterStore((state) => state.rotate)
	const crop = useFilterStore((state) => state.crop)
	const reorder = useFilterStore((state) => state.reorder)
	const askDelete = useFilterStore((state) => state.askDelete)

	return (
		<view className="toolbar">
			<view className="toolbar__item">
				<Tool
					icon="add"
					label={t("filter.add")}
					onClick={() => capture(null)}
				/>
			</view>
			<view className="toolbar__item">
				<Tool
					icon="camera"
					label={t("filter.retake")}
					onClick={() => capture(index)}
				/>
			</view>
			<view className="toolbar__item">
				<Tool icon="rotate" label={t("filter.rotate")} onClick={rotate} />
			</view>
			<view className="toolbar__item">
				<Tool icon="crop" label={t("filter.crop")} onClick={crop} />
			</view>
			<view className="toolbar__item">
				<Tool
					icon="reorder"
					label={t("filter.reorder")}
					disabled={single}
					onClick={reorder}
				/>
			</view>
			<view className="toolbar__item">
				<Tool
					icon="trash"
					label={t("common.delete")}
					name={t("filter.deletePage")}
					onClick={askDelete}
				/>
			</view>
		</view>
	)
}
