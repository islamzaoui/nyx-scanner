import { create } from "zustand"

import { useHomeStore } from "@/features/home/store"
import { renderKey } from "@/lib/hooks/use-renders"
import { docs, type FilterName, images, type Page } from "@/lib/native"
import { navigate } from "@/lib/navigation"
import { useScanSession } from "@/lib/store/scan-session"

export type Prompt = "delete" | "discard" | "rename" | null

interface FilterState {
	prompt: Prompt
	/** The rename field's text; only the rename sheet reads it. */
	draft: string
	saving: boolean
	zoomed: boolean
	/** Compare is held: the unfiltered page covers the filtered one. */
	comparing: boolean
	/** A swipe (or a stepper move) is between touch start and settle. */
	swiping: boolean
	/** Unfiltered renders for Compare, by render key. */
	unfiltered: Record<string, string>

	reset: () => void
	/** The bar's back button: asks first when there are unsaved changes. */
	leave: () => void
	/** The system back button: closes the topmost layer, or leaves. */
	back: () => void
	discard: () => void
	cancelPrompt: () => void
	openRename: () => void
	setDraft: (draft: string) => void
	rename: () => void
	askDelete: () => void
	/** Deletes the shown page; the last page takes the document with it. */
	deletePage: () => void
	/** Opens the camera to add pages. */
	addPages: () => void
	/** Opens the camera to retake the shown page. */
	retake: () => void
	crop: () => void
	reorder: () => void
	rotate: () => void
	setFilter: (filter: FilterName) => void
	save: () => void
	zoom: () => void
	unzoom: () => void
	startCompare: () => void
	stopCompare: () => void
	startSwipe: () => void
	/** A swipe or stepper move settled on page `to`. */
	settle: (to: number) => void
	/** Renders the unfiltered page Compare shows, ahead of the press. */
	prepareCompare: (page: Page) => void
}

const initial = {
	prompt: null,
	draft: "",
	saving: false,
	zoomed: false,
	comparing: false,
	swiping: false,
	unfiltered: {}
}

export const useFilterStore = create<FilterState>()((set, get) => {
	const session = useScanSession.getState
	const shown = () => session().pages[session().index]

	return {
		...initial,

		reset: () => set(initial),
		leave: () => {
			if (session().dirty) set({ prompt: "discard" })
			else navigate("/")
		},
		back: () => {
			const { zoomed, prompt } = get()
			if (zoomed) set({ zoomed: false })
			else if (prompt) set({ prompt: null })
			else get().leave()
		},
		discard: () => navigate("/"),
		cancelPrompt: () => set({ prompt: null }),

		openRename: () => set({ prompt: "rename", draft: session().name }),
		setDraft: (draft) => set({ draft }),
		rename: () => {
			const value = get().draft.trim()
			set({ prompt: null })
			if (value && value !== session().name) session().setName(value)
		},

		askDelete: () => set({ prompt: "delete" }),
		deletePage: () => {
			set({ prompt: null })
			const { docId, pages, index, removePage } = session()
			if (pages.length > 1) {
				removePage(index)
				return
			}
			// A scan that was never saved has nothing on disk to delete.
			if (!docId) {
				navigate("/")
				return
			}
			docs.remove(docId).then(() => {
				useHomeStore.getState().forget(docId)
				navigate("/")
			}, console.error)
		},

		addPages: () => {
			session().retake(null)
			navigate("/capture")
		},
		retake: () => {
			session().retake(session().index)
			navigate("/capture")
		},
		crop: () => navigate("/crop"),
		reorder: () => navigate("/reorder"),
		rotate: () => {
			const page = shown()
			if (!page) return
			session().updatePage(session().index, {
				rotation: (page.rotation + 270) % 360
			})
		},
		setFilter: (filter) => session().updatePage(session().index, { filter }),

		save: () => {
			if (get().saving) return
			set({ saving: true })
			const { docId, name, createdAt, pages, saved } = session()
			docs
				.save({ ...(docId ? { id: docId } : {}), name, createdAt, pages })
				.then(
					(doc) => {
						saved(doc)
						navigate("/export")
					},
					(error) => {
						console.error(error)
						set({ saving: false })
					}
				)
		},

		zoom: () => set({ zoomed: true }),
		unzoom: () => set({ zoomed: false }),
		startCompare: () => set({ comparing: true }),
		stopCompare: () => set({ comparing: false }),
		startSwipe: () => set({ swiping: true }),
		settle: (to) => {
			set({ swiping: false })
			session().setIndex(to)
		},

		prepareCompare: (page) => {
			const base = { ...page, filter: "original" as const }
			const key = renderKey(base)
			if (get().unfiltered[key]) return
			images.render(base).then((path) => {
				if (path)
					set((state) => ({ unfiltered: { ...state.unfiltered, [key]: path } }))
			}, console.error)
		}
	}
})

/** A sheet or the zoom viewer covers the pager. */
export const useCovered = () =>
	useFilterStore((state) => state.prompt !== null || state.zoomed)
