import { create } from "zustand"
import { useShallow } from "zustand/react/shallow"

import {
	type DocSummary,
	docs,
	images,
	openUrl,
	shareDocs,
	THUMBNAIL_SIDE
} from "@/lib/native"
import { navigate } from "@/lib/navigation"
import { useScanSession } from "@/lib/store/scan-session"
import { filterFiles, restoreFile } from "./utils"

interface HomeState {
	/** Null until the first list arrives. Kept across visits, so returning home does not start blank. */
	files: DocSummary[] | null
	query: string
	sidebarOpen: boolean
	/** Ids picked by long press; any at all puts the list in selection mode. */
	selected: ReadonlySet<string>
	sharing: boolean
	shareError: string
	deleting: DocSummary[] | null
	/** Kept after `deleting` clears, so the closing sheet keeps its title. */
	deleteTitle: string

	load: () => void
	/** Clears everything but the file list. */
	reset: () => void
	/** Drops a document deleted on another screen. */
	forget: (id: string) => void
	setQuery: (query: string) => void
	openSidebar: () => void
	closeSidebar: () => void
	/** Opens a link from the sidebar in the browser. */
	openLink: (url: string) => void
	toggle: (id: string) => void
	clearSelection: () => void
	selectAll: () => void
	share: () => void
	askDelete: (targets: DocSummary[]) => void
	cancelDelete: () => void
	confirmDelete: () => void
	openFile: (id: string) => void
	scan: () => void
	/** The system back button: closes the topmost layer, or leaves the app. */
	back: () => void
}

const transient = {
	query: "",
	sidebarOpen: false,
	selected: new Set<string>() as ReadonlySet<string>,
	sharing: false,
	shareError: "",
	deleting: null,
	deleteTitle: ""
}

/** Documents whose missing thumbnail has already been requested. */
const thumbRequested = new Set<string>()

export const useHomeStore = create<HomeState>()((set, get) => {
	const visible = () => filterFiles(get().files ?? [], get().query)
	const picked = () => {
		const { selected } = get()
		return visible().filter((file) => selected.has(file.id))
	}

	// The list reply only carries thumbnails already on disk, so the first
	// paint never waits on image rendering. Missing ones render on the image
	// worker and patch into the row when they land (which also warms the
	// cache for the next visit).
	const requestThumbnails = () => {
		for (const file of get().files ?? []) {
			if (file.thumbnail || !file.firstPage) continue
			if (thumbRequested.has(file.id)) continue
			thumbRequested.add(file.id)
			images.render(file.firstPage, THUMBNAIL_SIDE).then(
				(path) => {
					if (!path) return
					set((state) => ({
						files:
							state.files?.map((item) =>
								item.id === file.id && !item.thumbnail
									? { ...item, thumbnail: path }
									: item
							) ?? null
					}))
				},
				() => thumbRequested.delete(file.id)
			)
		}
	}

	return {
		files: null,
		...transient,

		load: () => {
			thumbRequested.clear()
			requestThumbnails()
			docs.list().then(
				(files) => {
					set({ files })
					requestThumbnails()
				},
				(error) => {
					console.error(error)
					set({ files: [] })
				}
			)
		},
		reset: () => set(transient),
		forget: (id) =>
			set((state) => ({
				files: state.files?.filter((file) => file.id !== id) ?? null
			})),
		setQuery: (query) => set({ query }),
		openSidebar: () => set({ sidebarOpen: true }),
		closeSidebar: () => set({ sidebarOpen: false }),
		openLink: (url) => openUrl(url),

		toggle: (id) => {
			if (get().sharing) return
			const selected = new Set(get().selected)
			if (!selected.delete(id)) selected.add(id)
			set({ selected, shareError: "" })
		},
		clearSelection: () => {
			if (get().sharing) return
			set({ selected: new Set(), shareError: "" })
		},
		selectAll: () => {
			if (get().sharing) return
			const all = visible()
			set({
				selected:
					picked().length === all.length
						? new Set()
						: new Set(all.map((file) => file.id))
			})
		},

		share: () => {
			if (get().sharing) return
			set({ sharing: true, shareError: "" })
			shareDocs(picked().map((file) => file.id)).then(
				() => set({ sharing: false, selected: new Set() }),
				(error: Error) =>
					set({ sharing: false, shareError: `Share failed: ${error.message}` })
			)
		},

		askDelete: (targets) => {
			const [first] = targets
			if (!first) return
			set({
				deleting: targets,
				deleteTitle:
					targets.length === 1
						? `Delete "${first.name}"?`
						: `Delete ${targets.length} documents?`
			})
		},
		cancelDelete: () => set({ deleting: null }),
		// Optimistic: the sheet closes and the rows leave in the same frame as
		// the tap; the native delete (queue + file IO + reply round-trip) lands
		// behind that. Only a failure puts a row back, at its old index.
		confirmDelete: () => {
			const { deleting, files } = get()
			if (!deleting) return
			const gone = new Set(deleting.map((file) => file.id))
			set({
				deleting: null,
				selected: new Set(),
				files: files?.filter((file) => !gone.has(file.id)) ?? null
			})
			for (const file of deleting) {
				const at = files?.findIndex((item) => item.id === file.id) ?? -1
				docs.remove(file.id).catch((error) => {
					console.error(error)
					set((state) => ({
						files: state.files ? restoreFile(state.files, file, at) : null
					}))
				})
			}
		},

		openFile: (id) => {
			docs.get(id).then((doc) => {
				useScanSession.getState().open(doc)
				navigate("/export")
			}, console.error)
		},
		scan: () => {
			useScanSession.getState().start()
			navigate("/capture")
		},

		back: () => {
			const { deleting, sidebarOpen, selected } = get()
			if (deleting) get().cancelDelete()
			else if (sidebarOpen) get().closeSidebar()
			else if (selected.size > 0) get().clearSelection()
			else docs.exit()
		}
	}
})

/** The files matching the search, in list order. */
export const useVisibleFiles = () =>
	useHomeStore(
		useShallow((state) => filterFiles(state.files ?? [], state.query))
	)

export const useSelecting = () =>
	useHomeStore((state) => state.selected.size > 0)
