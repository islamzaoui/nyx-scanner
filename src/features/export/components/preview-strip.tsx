import { ScrollView } from "@lynx-js/lynx-ui"
import { memo } from "@lynx-js/react"
import { clsx } from "clsx"

import { FadeImage } from "@/lib/components/ui/fade-image"
import { Skeleton } from "@/lib/components/ui/skeleton"
import { renderKey, useRenders } from "@/lib/hooks/use-renders"
import { fileUri, type Page } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"
import { useExportStore } from "../store"

/** Every page side by side; a tap zooms in. */
export function PreviewStrip() {
	const pages = useScanSession((state) => state.pages)
	const { renders } = useRenders(pages)

	return (
		<ScrollView
			className="fill"
			style={{ width: "100%" }}
			scrollOrientation="horizontal"
			scrollviewId="previews"
		>
			{pages.map((page) => (
				<Preview
					key={page.id}
					page={page}
					path={renders[renderKey(page)]}
					peek={pages.length > 1}
				/>
			))}
		</ScrollView>
	)
}

interface PreviewProps {
	page: Page
	/** Unset until the page has rendered. */
	path: string | undefined
	peek: boolean
}

/** Memoized, so a render landing updates its own page alone. */
const Preview = memo(function Preview({ page, path, peek }: PreviewProps) {
	const zoom = useExportStore((state) => state.zoom)
	return (
		<view
			className={clsx("preview", peek && "preview--peek")}
			bindtap={() => zoom(page)}
		>
			{path ? <FadeImage src={fileUri(path)} /> : <Skeleton className="full" />}
		</view>
	)
})
