import { ZoomViewer } from "@/lib/components/zoom-viewer"
import { useExportStore } from "../store"

export function ExportZoom() {
	const page = useExportStore((state) => state.zoomed)
	const unzoom = useExportStore((state) => state.unzoom)

	return page ? <ZoomViewer page={page} onClose={unzoom} /> : null
}
