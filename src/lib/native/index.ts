/** A scanned page. The original photo is kept; edits apply when rendering. */
export interface Page {
	id: string
	original: string
	/** Corners as x,y pairs from the top left, clockwise, in 0..1 of the photo. */
	quad: number[]
	filter: FilterName
	rotation: number
}

export type FilterName =
	"original" | "enhance" | "magic" | "noshadow" | "bw" | "eco" | "gray"

export interface Doc {
	id: string
	name: string
	createdAt: number
	pages: Page[]
}

export interface DocSummary {
	id: string
	name: string
	updatedAt: number
	pageCount: number
	/** Cached preview of the first page, or "" until it has been rendered. */
	thumbnail: string
	/** The first page, so a missing thumbnail can be rendered on demand. */
	firstPage: Page | null
}

/**
 * Long side of on-screen previews. Sized for the stage (~720px wide), not
 * larger: every preview page is warped, filtered and decoded, and oversized
 * previews made paging and filter changes jank. Exports render full-size.
 */
export const PREVIEW_SIDE = 1024

/**
 * Neighbouring pages preview at this size until they become the focused
 * page and are re-rendered at PREVIEW_SIDE: rendering and decoding two
 * extra pages per swipe at full size kept the CPU saturated mid-gesture.
 */
export const NEIGHBOUR_PREVIEW_SIDE = 512

/** Long side of the zoomable page; matches exports (`Images.MAX_SIDE`). */
export const ZOOM_SIDE = 3000

/** Long side of home-list thumbnails; must match `Store.THUMBNAIL_SIDE`. */
export const THUMBNAIL_SIDE = 320

export const fileUri = (path: string) => (path ? `file://${path}` : "")

function call<T>(run: (callback: (reply: string) => void) => void): Promise<T> {
	"background only"
	return new Promise((resolve, reject) => {
		run((reply) => {
			const { data, error } = JSON.parse(reply) as { data: T; error?: string }
			if (error === undefined) resolve(data)
			else reject(new Error(error))
		})
	})
}

export const docs = {
	list: () => {
		"background only"
		return call<DocSummary[]>((done) => NativeModules.NyxDocs.list(done))
	},
	get: (id: string) => {
		"background only"
		return call<Doc>((done) => NativeModules.NyxDocs.get(id, done))
	},
	save: (doc: Omit<Doc, "id"> & { id?: string }) => {
		"background only"
		return call<Doc>((done) =>
			NativeModules.NyxDocs.save(JSON.stringify(doc), done)
		)
	},
	rename: (id: string, name: string) => {
		"background only"
		return call<Doc>((done) => NativeModules.NyxDocs.rename(id, name, done))
	},
	remove: (id: string) => {
		"background only"
		return call<null>((done) => NativeModules.NyxDocs.remove(id, done))
	},
	exit: () => {
		"background only"
		NativeModules.NyxDocs.exit()
	}
}

export const images = {
	render: (page: Page, maxSide = PREVIEW_SIDE) => {
		"background only"
		return call<string>((done) =>
			NativeModules.NyxImage.render(JSON.stringify(page), maxSide, done)
		)
	},
	prerender: (page: Page, maxSide = PREVIEW_SIDE) => {
		"background only"
		NativeModules.NyxImage.prerender(JSON.stringify(page), maxSide)
	},
	importImages: () => {
		"background only"
		return call<Page[]>((done) => NativeModules.NyxImage.importImages(done))
	}
}

/** Camera flash behaviour: no flash, fire only in the dark, fire on capture, or keep the torch on. */
export type FlashMode = "off" | "auto" | "on" | "torch"

export type ExportKind = "toGallery" | "toPdf" | "share"

export function exportPages(kind: ExportKind, name: string, pages: Page[]) {
	"background only"
	return call<string | null>((done) =>
		NativeModules.NyxExport[kind](name, JSON.stringify(pages), done)
	)
}

/** Opens the share sheet with one PDF per document, titled as the page words it. */
export function shareDocs(ids: string[], title: string) {
	"background only"
	return call<null>((done) =>
		NativeModules.NyxExport.shareDocs(JSON.stringify(ids), title, done)
	)
}

/** Opens a web link in the browser. */
export function openUrl(url: string) {
	"background only"
	NativeModules.NyxSystem.openUrl(url)
}

/** Saves the theme and recolours the system bars to match. */
export function setNativeTheme(theme: "dark" | "light") {
	"background only"
	NativeModules.NyxSystem.setTheme(theme)
}

/** Saves the language choice ("system" or a language code) for the next launch. */
export function setNativeLanguage(setting: string) {
	"background only"
	NativeModules.NyxSystem.setLanguage(setting)
}

/** Calls a method on a native element found by its `id`. */
export function invokeElement<T>(id: string, method: string): Promise<T> {
	"background only"
	return new Promise((resolve, reject) => {
		lynx
			.createSelectorQuery()
			.select(`#${id}`)
			.invoke({
				method,
				success: (result: T) => resolve(result),
				fail: (result: { code: number; data?: unknown }) =>
					reject(new Error(String(result.data ?? result.code)))
			})
			.exec()
	})
}
