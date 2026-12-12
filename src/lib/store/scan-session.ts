import { create } from "zustand"

import type { Doc, Page } from "../native/index.js"

export type CaptureMode = "batch" | "single"

interface ScanSession {
	/** Unset until the document is first saved. */
	docId: string | undefined
	name: string
	createdAt: number
	pages: Page[]
	/** The page shown on the filter screen. */
	index: number
	/** Pages still waiting for their flattening animation. */
	incoming: number[]
	/** Set while retaking a page. */
	replacing: number | null
	mode: CaptureMode
	dirty: boolean

	start: () => void
	open: (doc: Doc) => void
	saved: (doc: Doc) => void
	setMode: (mode: CaptureMode) => void
	setName: (name: string) => void
	setIndex: (index: number) => void
	/** Adds captured pages, or puts the first in place of the page being retaken. */
	addPages: (pages: Page[]) => void
	clearIncoming: () => void
	retake: (index: number | null) => void
	updatePage: (index: number, change: Partial<Page>) => void
	removePage: (index: number) => void
}

export function defaultName(date: Date) {
	const two = (value: number) => String(value).padStart(2, "0")
	return `Scan ${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}.${two(date.getMinutes())}`
}

export const useScanSession = create<ScanSession>()((set) => ({
	docId: undefined,
	name: "",
	createdAt: 0,
	pages: [],
	index: 0,
	incoming: [],
	replacing: null,
	mode: "single",
	dirty: false,

	start: () => {
		const now = new Date()
		set({
			docId: undefined,
			name: defaultName(now),
			createdAt: now.getTime(),
			pages: [],
			index: 0,
			incoming: [],
			replacing: null,
			dirty: false
		})
	},
	open: (doc) => {
		set({
			docId: doc.id,
			name: doc.name,
			createdAt: doc.createdAt,
			pages: doc.pages,
			index: 0,
			incoming: [],
			replacing: null,
			dirty: false
		})
	},
	saved: (doc) => set({ docId: doc.id, dirty: false }),
	setMode: (mode) => set({ mode }),
	setName: (name) => set({ name, dirty: true }),
	setIndex: (index) => set({ index }),
	addPages: (added) => {
		if (added.length === 0) return
		set((state) => {
			const pages = [...state.pages]
			const at = state.replacing ?? pages.length
			if (state.replacing === null) pages.push(...added)
			else pages[at] = added[0] as Page
			const count = state.replacing === null ? added.length : 1
			const fresh = Array.from({ length: count }, (_, offset) => at + offset)
			return {
				pages,
				index: at,
				incoming: [...state.incoming, ...fresh],
				dirty: true
			}
		})
	},
	clearIncoming: () => set({ incoming: [], replacing: null }),
	retake: (index) => set({ replacing: index }),
	updatePage: (index, change) => {
		set((state) => ({
			pages: state.pages.map((page, i) =>
				i === index ? { ...page, ...change } : page
			),
			dirty: true
		}))
	},
	removePage: (index) => {
		set((state) => {
			const pages = state.pages.filter((_, i) => i !== index)
			return {
				pages,
				index: Math.max(0, Math.min(state.index, pages.length - 1)),
				dirty: true
			}
		})
	}
}))
