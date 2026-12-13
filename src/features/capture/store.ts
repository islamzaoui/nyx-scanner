import { create } from "zustand"

import { type FlashMode, images, invokeElement, type Page } from "@/lib/native"
import { navigate } from "@/lib/navigation"
import { useScanSession } from "@/lib/store/scan-session"
import { FLASH_MODES } from "./constants"

interface CaptureState {
	flash: FlashMode
	/** The camera sees a document. */
	found: boolean
	busy: boolean
	error: string
	/** Counts shutter presses, to replay the flash over the viewfinder. */
	shots: number

	reset: () => void
	cycleFlash: () => void
	setFound: (found: boolean) => void
	setError: (error: string) => void
	shoot: () => void
	importPhotos: () => void
	/** Goes on to flatten the pages taken so far. */
	done: () => void
	close: () => void
}

const initial = {
	flash: "off" as FlashMode,
	found: false,
	busy: false,
	error: "",
	shots: 0
}

export const useCaptureStore = create<CaptureState>()((set, get) => {
	/** Adds the pages `take` resolves to; `finish` moves on once there are any. */
	const take = (pages: () => Promise<Page[]>, finish: boolean) => {
		if (get().busy) return
		set({ busy: true, error: "" })
		pages().then(
			(added) => {
				useScanSession.getState().addPages(added)
				if (added.length > 0 && finish) navigate("/transform")
				else set({ busy: false })
			},
			(reason: Error) => set({ error: reason.message, busy: false })
		)
	}

	return {
		...initial,

		reset: () => set(initial),
		cycleFlash: () => {
			const at = FLASH_MODES.findIndex((mode) => mode.value === get().flash)
			set({ flash: FLASH_MODES[(at + 1) % FLASH_MODES.length]?.value ?? "off" })
		},
		setFound: (found) => set({ found }),
		setError: (error) => set({ error }),

		shoot: () => {
			if (get().busy) return
			set((state) => ({ shots: state.shots + 1 }))
			const { mode, replacing } = useScanSession.getState()
			take(
				() =>
					invokeElement<{ page: string }>("camera", "takePhoto").then(
						(result) => [JSON.parse(result.page) as Page]
					),
				replacing !== null || mode === "single"
			)
		},
		importPhotos: () => take(images.importImages, true),

		done: () => navigate("/transform"),
		close: () => {
			const session = useScanSession.getState()
			session.retake(null)
			if (session.incoming.length > 0) navigate("/transform")
			else navigate(session.pages.length > 0 ? "/filter" : "/")
		}
	}
})
