import { memo, useState } from "@lynx-js/react"
import { clsx } from "clsx"

import { type Size, Turnable } from "@/lib/components/ui/turnable"
import { usePresence } from "@/lib/hooks/use-presence"
import { renderKey } from "@/lib/hooks/use-renders"
import { fileUri } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"
import { useFilterStore } from "../store"

/** Length of the exit; must match `.fade-out`. */
const FADE_OUT_MS = 160

/**
 * While Compare is held, the flattened original (or the raw photo until that
 * render lands) covers the filtered page.
 */
export const CompareLayer = memo(function CompareLayer() {
	const comparing = useFilterStore((state) => state.comparing)
	const page = useScanSession((state) => state.pages[state.index])
	const unfiltered = useFilterStore((state) =>
		page
			? state.unfiltered[
					renderKey({ ...page, rotation: 0, filter: "original" })
				]
			: undefined
	)
	const shown = usePresence(comparing, FADE_OUT_MS)
	const [size, setSize] = useState<Size>()

	if (!shown || !page) return null
	return (
		<view
			className={clsx(
				"overlay compare-layer",
				comparing ? "fade-in" : "fade-out"
			)}
			key={page.id}
		>
			<Turnable rotation={page.rotation} image={size}>
				<image
					className="full"
					mode="aspectFit"
					src={fileUri(unfiltered ?? page.original)}
					bindload={(event) =>
						setSize({ width: event.detail.width, height: event.detail.height })
					}
				/>
			</Turnable>
		</view>
	)
})
