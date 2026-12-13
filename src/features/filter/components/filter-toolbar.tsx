import { Tool } from "@/lib/components/tool"
import { useScanSession } from "@/lib/store/scan-session"
import { useFilterStore } from "../store"

export function FilterToolbar() {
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
				<Tool icon="add" label="Add" onClick={() => capture(null)} />
			</view>
			<view className="toolbar__item">
				<Tool icon="camera" label="Retake" onClick={() => capture(index)} />
			</view>
			<view className="toolbar__item">
				<Tool icon="rotate" label="Rotate" onClick={rotate} />
			</view>
			<view className="toolbar__item">
				<Tool icon="crop" label="Crop" onClick={crop} />
			</view>
			<view className="toolbar__item">
				<Tool
					icon="reorder"
					label="Reorder"
					disabled={single}
					onClick={reorder}
				/>
			</view>
			<view className="toolbar__item">
				<Tool
					icon="trash"
					label="Delete"
					name="Delete page"
					onClick={askDelete}
				/>
			</view>
		</view>
	)
}
