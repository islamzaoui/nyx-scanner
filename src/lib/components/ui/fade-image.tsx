import { useEffect, useState } from "@lynx-js/react"

import type { Size } from "./turnable"

const FADE_MS = 200

/**
 * Fills its parent and cross-fades between sources: the previous image stays
 * up until the new one has decoded, so swapping never flashes a blank frame.
 */
export function FadeImage({
	src,
	onSize
}: {
	src: string
	/** Called with the natural size of each image that decodes. */
	onSize?: (size: Size) => void
}) {
	const [below, setBelow] = useState(src)
	const [loaded, setLoaded] = useState("")

	useEffect(() => {
		if (loaded !== src) return
		const timer = setTimeout(() => setBelow(src), FADE_MS)
		return () => clearTimeout(timer)
	}, [loaded, src])

	// Keyed by source so the outgoing element is kept, not reloaded.
	const sources = below && below !== src ? [below, src] : [src]
	return (
		<view className="stage full">
			{sources.map((source) => (
				<image
					key={source}
					className="fade-image"
					style={{
						opacity: source !== below && loaded !== source ? "0" : "1"
					}}
					mode="aspectFit"
					src={source}
					bindload={(event) => {
						setLoaded(source)
						onSize?.({
							width: event.detail.width,
							height: event.detail.height
						})
					}}
					binderror={() => setLoaded(source)}
				/>
			))}
		</view>
	)
}
