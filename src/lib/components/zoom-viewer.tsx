import { useEffect, useState } from "@lynx-js/react"

import { Tool } from "@/lib/components/tool"
import { Spinner } from "@/lib/components/ui/spinner"
import { useT } from "@/lib/i18n"
import { images, type Page, ZOOM_SIDE } from "@/lib/native"

/**
 * One page full screen at export resolution, to check that it is readable.
 * The gestures (pinch, drag, double tap) are handled natively.
 */
export function ZoomViewer({
	page,
	onClose
}: {
	page: Page
	onClose: () => void
}) {
	const t = useT()
	const [path, setPath] = useState("")

	useEffect(() => {
		let cancelled = false
		images.render(page, ZOOM_SIDE).then((rendered) => {
			if (!cancelled) setPath(rendered)
		}, console.error)
		return () => {
			cancelled = true
		}
	}, [page])

	return (
		<view className="overlay viewer fade-in" flatten={false}>
			{path ? (
				<nyx-zoom className="full" src={path} />
			) : (
				<view className="full center">
					<Spinner />
				</view>
			)}
			<view className="viewer__close">
				<Tool icon="close" name={t("export.closeZoom")} onClick={onClose} />
			</view>
		</view>
	)
}
