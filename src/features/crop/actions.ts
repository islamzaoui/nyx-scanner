import { images, invokeElement } from "@/lib/native"
import { navigate } from "@/lib/navigation"
import { useScanSession } from "@/lib/store/scan-session"

/** Id of the `nyx-crop` element. */
export const CROP_ID = "crop"

export const closeCrop = () => navigate("/filter")

export function applyCrop() {
	invokeElement<{ quad: string }>(CROP_ID, "getQuad").then((result) => {
		const quad = result.quad.split(",").map(Number)
		const { pages, index, updatePage } = useScanSession.getState()
		const page = pages[index]
		if (page && quad.join() !== page.quad.join()) {
			updatePage(index, { quad })
			// Start the recropped render now, in parallel with the navigation
			// back, so the viewer usually has the new image (native cache)
			// before its first request even goes out. The pager's previous
			// image stays up meanwhile regardless.
			images.render({ ...page, quad }).catch(() => {})
		}
		closeCrop()
	}, console.error)
}

export function selectWholePhoto() {
	invokeElement(CROP_ID, "selectAll").catch(console.error)
}
