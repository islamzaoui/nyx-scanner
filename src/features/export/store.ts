import { create } from "zustand"

import { i18n } from "@/lib/i18n"
import { type ExportKind, exportPages, type Page } from "@/lib/native"
import { navigate } from "@/lib/navigation"
import { useScanSession } from "@/lib/store/scan-session"
import type { ExportAction } from "./constants"

interface ExportState {
	busy: ExportKind | null
	status: string
	saveOpen: boolean
	zoomed: Page | null

	reset: () => void
	run: (action: ExportAction) => void
	openSave: () => void
	closeSave: () => void
	zoom: (page: Page) => void
	unzoom: () => void
	edit: () => void
	leave: () => void
	/** The system back button: closes the topmost layer, or leaves. */
	back: () => void
}

const initial = {
	busy: null,
	status: "",
	saveOpen: false,
	zoomed: null
}

export const useExportStore = create<ExportState>()((set, get) => ({
	...initial,

	reset: () => set(initial),
	run: (action) => {
		set({ saveOpen: false })
		if (get().busy) return
		set({ busy: action.kind, status: i18n.t("export.exporting") })
		const { name, pages } = useScanSession.getState()
		// A reply landing after leaving (which resets `busy`) is dropped.
		const finish = (status: string) => {
			if (get().busy === action.kind) set({ busy: null, status })
		}
		exportPages(action.kind, name, pages).then(
			(folder) => finish(action.done(i18n.t, folder ?? "")),
			(error: Error) =>
				finish(i18n.t("export.failed", { message: error.message }))
		)
	},
	openSave: () => set({ saveOpen: true }),
	closeSave: () => set({ saveOpen: false }),
	zoom: (zoomed) => set({ zoomed }),
	unzoom: () => set({ zoomed: null }),
	edit: () => navigate("/filter"),
	leave: () => navigate("/"),
	back: () => {
		const { zoomed, saveOpen } = get()
		if (zoomed) get().unzoom()
		else if (saveOpen) get().closeSave()
		else get().leave()
	}
}))
