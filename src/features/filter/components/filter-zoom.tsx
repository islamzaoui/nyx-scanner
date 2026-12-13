import { ZoomViewer } from "@/lib/components/zoom-viewer"
import { useScanSession } from "@/lib/store/scan-session"
import { useFilterStore } from "../store"

export function FilterZoom() {
	const zoomed = useFilterStore((state) => state.zoomed)
	const unzoom = useFilterStore((state) => state.unzoom)
	const page = useScanSession((state) => state.pages[state.index])

	return zoomed && page ? <ZoomViewer page={page} onClose={unzoom} /> : null
}
