import { useScanSession } from "@/lib/store/scan-session"
import { useTransformStore } from "../store"

/** Animates the current page from its photo to the flattened crop. */
export function WarpStage() {
	const step = useTransformStore((state) => state.step)
	const animationFinished = useTransformStore(
		(state) => state.animationFinished
	)
	const page = useScanSession(
		(state) => state.pages[state.incoming[step] ?? -1]
	)

	return (
		<view className="stage stage--black">
			{page ? (
				<nyx-warp
					key={page.id}
					className="full"
					src={page.original}
					quad={page.quad.join()}
					bindfinish={animationFinished}
				/>
			) : null}
		</view>
	)
}
