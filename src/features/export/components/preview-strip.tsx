import { ScrollView } from "@lynx-js/lynx-ui"
import { clsx } from "clsx"

import { FadeImage } from "@/lib/components/ui/fade-image"
import { Skeleton } from "@/lib/components/ui/skeleton"
import { renderKey, useRenders } from "@/lib/hooks/use-renders"
import { fileUri } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"
import { useExportStore } from "../store"

/** Every page side by side; a tap zooms in. */
export function PreviewStrip() {
	const pages = useScanSession((state) => state.pages)
	const zoom = useExportStore((state) => state.zoom)
	const { renders } = useRenders(pages)

	return (
		<ScrollView
			className="fill"
			style={{ width: "100%" }}
			scrollOrientation="horizontal"
			scrollviewId="previews"
		>
			{pages.map((page) => {
				const shown = renders[renderKey(page)]
				return (
					<view
						key={page.id}
						className={clsx("preview", pages.length > 1 && "preview--peek")}
						bindtap={() => zoom(page)}
					>
						{shown ? (
							<FadeImage src={fileUri(shown)} />
						) : (
							<Skeleton className="full" />
						)}
					</view>
				)
			})}
		</ScrollView>
	)
}
