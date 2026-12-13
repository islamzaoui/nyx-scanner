import { useScanSession } from "@/lib/store/scan-session"
import { CROP_ID } from "../actions"

export function CropStage() {
	const page = useScanSession((state) => state.pages[state.index])

	return (
		<view className="stage stage--black">
			{page ? (
				<nyx-crop
					id={CROP_ID}
					className="full"
					src={page.original}
					quad={page.quad.join()}
				/>
			) : null}
		</view>
	)
}
