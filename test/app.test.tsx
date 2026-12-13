import "@testing-library/jest-dom"
import {
	act,
	createEvent,
	fireEvent,
	render,
	renderHook,
	waitFor
} from "@lynx-js/react/testing-library"
import { expect, test } from "@rstest/core"

import {
	createMemoryHistory,
	createRouter,
	RouterProvider
} from "@tanstack/react-router"

import { App } from "../src/app/App"
import { filterFiles, restoreFile } from "../src/features/home/utils"
import { Confirm } from "../src/lib/components/confirm"
import {
	priorityPages,
	renderKey,
	useRenders
} from "../src/lib/hooks/use-renders"
import type { DocSummary, Page } from "../src/lib/native"
import { defaultName, useScanSession } from "../src/lib/store/scan-session"
import { routeTree } from "../src/route-tree.generated"

const reply = (data: unknown) => (done: (reply: string) => void) =>
	done(JSON.stringify({ data }))

const makePage = (id: string): Page => ({
	id,
	original: id,
	quad: [0, 0, 1, 0, 1, 1, 0, 1],
	filter: "magic",
	rotation: 0
})

/** Page ids the native render was asked for, in order. */
const renderCalls: string[] = []
/** When set, native renders are held until the test completes them by id. */
let heldRenders: Map<string, (reply: string) => void> | null = null
/** Page ids whose next render native answers "" for (a dropped render). */
const emptyRenders = new Set<string>()
/** Document ids native was asked to remove, in order. */
const removeCalls: string[] = []
/** Export kinds native was asked for, in order. */
const exportCalls: string[] = []
/** Document id lists native was asked to share. */
const shareCalls: string[][] = []
const shareTitles: string[] = []
/** Links native was asked to open, in order. */
const openedUrls: string[] = []
/** Themes native was asked to save, in order. */
const savedThemes: string[] = []

Object.assign(globalThis, {
	NativeModules: {
		NyxDocs: {
			list: reply([]),
			remove: (id: string, done: (reply: string) => void) => {
				removeCalls.push(id)
				done(JSON.stringify({ data: null }))
			},
			exit: () => {}
		},
		NyxImage: {
			render: (
				page: string,
				_maxSide: number,
				done: (reply: string) => void
			) => {
				const { id } = JSON.parse(page) as { id: string }
				renderCalls.push(id)
				if (emptyRenders.delete(id)) {
					done(JSON.stringify({ data: "" }))
				} else if (heldRenders) heldRenders.set(id, done)
				else done(JSON.stringify({ data: `/render/${id}.jpg` }))
			},
			prerender: () => {}
		},
		NyxSystem: {
			openUrl: (url: string) => openedUrls.push(url),
			setTheme: (theme: string) => savedThemes.push(theme)
		}
	}
})

const completeHeld = (id: string) => {
	const done = heldRenders?.get(id)
	if (!done) throw new Error(`No held render for ${id}`)
	heldRenders?.delete(id)
	done(JSON.stringify({ data: `/render/${id}.jpg` }))
}

test("starts a scan from the empty home screen", async () => {
	const { container, findByText } = render(<App />)
	expect(await findByText("No scans yet")).toBeInTheDocument()
	// Centred against the whole screen, not just the space below the top bar.
	expect(container.querySelector(".home-empty")).not.toBeNull()

	const scan = container.querySelector('[accessibility-label="Scan"]')
	if (!scan) throw new Error("Scan button not found")
	fireEvent.tap(scan)

	expect(await findByText("Batch")).toBeInTheDocument()

	// The flash button cycles off → auto → on → torch → off.
	expect(await findByText("Off")).toBeInTheDocument()
	fireEvent.tap(await findByText("Off"))
	expect(await findByText("Auto")).toBeInTheDocument()
	fireEvent.tap(await findByText("Auto"))
	expect(await findByText("On")).toBeInTheDocument()
	fireEvent.tap(await findByText("On"))
	expect(await findByText("Torch")).toBeInTheDocument()
	fireEvent.tap(await findByText("Torch"))
	expect(await findByText("Off")).toBeInTheDocument()
})

test("a retaken page replaces the old one instead of adding to it", () => {
	useScanSession.getState().start()
	useScanSession.getState().addPages([makePage("a"), makePage("b")])
	useScanSession.getState().clearIncoming()
	useScanSession.getState().retake(0)
	useScanSession.getState().addPages([makePage("c")])

	const { pages, incoming } = useScanSession.getState()
	expect(pages.map((p) => p.id)).toEqual(["c", "b"])
	expect(incoming).toEqual([0])
})

test("priorityPages puts the focused page and its neighbours first", () => {
	const pages = ["a", "b", "c", "d"].map(makePage)
	const ids = (list: Page[]) => list.map((page) => page.id)
	expect(ids(priorityPages(pages, 1))).toEqual(["b", "c", "a", "d"])
	expect(ids(priorityPages(pages, 0))).toEqual(["a", "b", "c", "d"])
	expect(ids(priorityPages(pages, 3))).toEqual(["d", "c", "a", "b"])
	expect(ids(priorityPages(pages))).toEqual(["a", "b", "c", "d"])
})

test("useRenders only requests the focused page and two pages either side", async () => {
	renderCalls.length = 0
	heldRenders = new Map()
	const pages = ["a", "b", "c", "d", "e", "f"].map(makePage)
	const { result, rerender, unmount } = renderHook(
		({ focus }: { focus: number }) => useRenders(pages, focus),
		{ initialProps: { focus: 2 } }
	)

	// Focused page first, then the requested window; "f" (three away) is
	// never requested, so no render completions land while swiping.
	expect(renderCalls).toEqual(["c", "d", "b", "a", "e"])
	expect(result.current.pending.has(renderKey(pages[2] as Page))).toBe(true)
	expect(result.current.renders[renderKey(pages[2] as Page)]).toBeUndefined()

	await act(async () => {
		completeHeld("c")
		completeHeld("d")
		completeHeld("b")
		completeHeld("a")
		completeHeld("e")
	})
	await waitFor(() =>
		expect(result.current.renders[renderKey(pages[2] as Page)]).toBe(
			"/render/c.jpg"
		)
	)
	expect(renderCalls).toEqual(["c", "d", "b", "a", "e"])
	expect(result.current.pending.size).toBe(0)

	// Swiping to the last page makes its window the requested set.
	rerender({ focus: 5 })
	expect(renderCalls).toContain("f")
	await act(async () => completeHeld("f"))
	await waitFor(() =>
		expect(result.current.renders[renderKey(pages[5] as Page)]).toBe(
			"/render/f.jpg"
		)
	)
	expect(result.current.pending.size).toBe(0)
	heldRenders = null
	unmount()
})

test("useRenders re-asks for a render native dropped while still wanted", async () => {
	renderCalls.length = 0
	heldRenders = null
	const page = makePage("retry-a")
	emptyRenders.add("retry-a")

	const { result, unmount } = renderHook(() => useRenders([page], 0))

	// The first answer is "" (dropped); the hook must ask again on its own
	// rather than leaving the page blank until the next focus change.
	await waitFor(() =>
		expect(result.current.renders[renderKey(page)]).toBe("/render/retry-a.jpg")
	)
	expect(renderCalls.filter((id) => id === "retry-a").length).toBe(2)
	expect(result.current.pending.size).toBe(0)
	unmount()
})

test("Confirm animates out before unmounting", async () => {
	let cancelled = 0
	let confirmed = 0
	const props = {
		title: "Rename",
		action: "Save",
		onCancel: () => {
			cancelled++
		},
		onConfirm: () => {
			confirmed++
		}
	}
	const { container, rerender, unmount } = render(
		<Confirm {...props} show={false} />
	)
	expect(container.textContent).toBe("")

	rerender(<Confirm {...props} show={true} />)
	expect(container.textContent).toContain("Rename")

	const button = (label: string) =>
		container.querySelector(`[accessibility-label="${label}"]`) as Element
	fireEvent.tap(button("Cancel"))
	expect(cancelled).toBe(1)
	fireEvent.tap(button("Save"))
	expect(confirmed).toBe(1)

	rerender(<Confirm {...props} show={false} />)
	// Stays for the exit animation, then unmounts.
	expect(container.textContent).toContain("Rename")
	await waitFor(() => expect(container.textContent).toBe(""))
	unmount()
})

test("home renders missing thumbnails on demand instead of blocking the list", async () => {
	renderCalls.length = 0
	const native = (
		globalThis as unknown as {
			NativeModules: { NyxDocs: Record<string, unknown> }
		}
	).NativeModules.NyxDocs
	native.list = reply([
		{
			id: "doc-1",
			name: "Alpha scan",
			updatedAt: 2000,
			pageCount: 2,
			thumbnail: "/thumb/doc-1.jpg",
			firstPage: null
		},
		{
			id: "doc-2",
			name: "Beta scan",
			updatedAt: 1000,
			pageCount: 1,
			thumbnail: "",
			firstPage: makePage("thumb-b")
		}
	])

	try {
		// A fresh router at "/": earlier App tests leave the shared router
		// on /capture, and this test needs the home route. (The Lynx <list>
		// keeps items in a native snapshot, so rows are asserted through the
		// list's update info rather than by text.)
		const homeRouter = createRouter({
			routeTree,
			history: createMemoryHistory({ initialEntries: ["/"] }),
			isServer: false
		})
		const { container, unmount } = render(
			<RouterProvider router={homeRouter} />
		)

		// Both rows reach the list, and the one missing a thumbnail asks the
		// image worker for it right away (the other already has one on disk).
		await waitFor(() =>
			expect(
				container.querySelector("list")?.getAttribute("update-list-info")
			).toContain("doc-1")
		)
		expect(
			container.querySelector("list")?.getAttribute("update-list-info")
		).toContain("doc-2")
		await waitFor(() => expect(renderCalls).toContain("thumb-b"))
		expect(renderCalls).toEqual(["thumb-b"])
		unmount()
	} finally {
		native.list = reply([])
	}
})

test("home search filters by name and the menu toggles the sidebar", async () => {
	const native = (
		globalThis as unknown as {
			NativeModules: { NyxDocs: Record<string, unknown> }
		}
	).NativeModules.NyxDocs
	native.list = reply([
		{
			id: "doc-1",
			name: "Alpha scan",
			updatedAt: 2000,
			pageCount: 2,
			thumbnail: "/thumb/doc-1.jpg",
			firstPage: null
		},
		{
			id: "doc-2",
			name: "Beta scan",
			updatedAt: 1000,
			pageCount: 1,
			thumbnail: "/thumb/doc-2.jpg",
			firstPage: null
		}
	])

	try {
		const homeRouter = createRouter({
			routeTree,
			history: createMemoryHistory({ initialEntries: ["/"] }),
			isServer: false
		})
		const { container, findByText, unmount } = render(
			<RouterProvider router={homeRouter} />
		)
		const find = (selector: string) => {
			const element = container.querySelector(selector)
			if (!element) throw new Error(`${selector} not found`)
			return element
		}
		const listInfo = () =>
			container.querySelector("list")?.getAttribute("update-list-info") ?? ""
		const searchInput = () => {
			const search = container.querySelector(".home-search__input")
			if (!search) throw new Error("Search input not found")
			return search
		}
		// The Lynx fireEvent helpers have no input event, and its wrapper
		// rejects real input elements, so dispatch the bindinput event the
		// native input's main-thread handler listens for directly.
		const typeSearch = (value: string) => {
			const search = searchInput()
			const event = createEvent("bindEvent:input", search)
			Object.assign(event, {
				detail: {
					value,
					selectionStart: value.length,
					selectionEnd: value.length,
					isComposing: false
				}
			})
			act(() => {
				search.dispatchEvent(event)
			})
		}

		await waitFor(() => expect(listInfo()).toContain("doc-1"))
		expect(listInfo()).toContain("doc-2")
		// The placeholder label shows while the field is empty.
		expect(await findByText("Search documents")).toBeInTheDocument()

		// A query with no matches swaps the list for the no-results state.
		typeSearch("zzz")
		expect(container.querySelector(".home-search__placeholder")).toBeNull()
		expect(await findByText('No results for "zzz"')).toBeInTheDocument()
		expect(container.querySelector(".home-empty")).not.toBeNull()

		// Clearing the query brings the documents back.
		typeSearch("")
		await waitFor(() => expect(listInfo()).toContain("doc-2"))

		// The menu button opens the sidebar; a backdrop tap closes it again.
		const menu = container.querySelector('[accessibility-label="Open menu"]')
		if (!menu) throw new Error("Open menu button not found")
		fireEvent.tap(menu)
		await waitFor(() =>
			expect(container.querySelector(".drawer__surface")).not.toBeNull()
		)

		// Its links open in the browser.
		fireEvent.tap(find('[accessibility-label="Source code"]'))
		fireEvent.tap(find('[accessibility-label="Report an issue"]'))
		expect(openedUrls).toEqual([
			"https://github.com/islamzaoui/nyx-scanner",
			"https://github.com/islamzaoui/nyx-scanner/issues/new/choose"
		])

		// The switch restyles the app and saves the theme natively.
		expect(container.querySelector(".theme-dark")).not.toBeNull()
		fireEvent.tap(find('[accessibility-label="Dark mode, on"]'))
		await waitFor(() =>
			expect(container.querySelector(".theme-light")).not.toBeNull()
		)
		expect(savedThemes).toEqual(["light"])
		fireEvent.tap(find('[accessibility-label="Dark mode, off"]'))
		await waitFor(() =>
			expect(container.querySelector(".theme-dark")).not.toBeNull()
		)

		const backdrop = container.querySelector(".drawer-backdrop")
		if (!backdrop) throw new Error("Sidebar backdrop not found")
		fireEvent.tap(backdrop)
		await waitFor(() =>
			expect(container.querySelector(".drawer__surface")).toBeNull()
		)
		unmount()
	} finally {
		native.list = reply([])
	}
})

test("long press selects documents to share or delete together", async () => {
	const native = (
		globalThis as unknown as {
			NativeModules: {
				NyxDocs: Record<string, unknown>
				NyxExport?: Record<string, unknown>
			}
		}
	).NativeModules
	const summary = (id: string): DocSummary => ({
		id,
		name: id,
		updatedAt: 0,
		pageCount: 1,
		thumbnail: `/thumb/${id}.jpg`,
		firstPage: null
	})
	native.NyxDocs.list = reply([summary("doc-1"), summary("doc-2")])
	const previousExport = native.NyxExport
	native.NyxExport = {
		shareDocs: (ids: string, title: string, done: (reply: string) => void) => {
			shareCalls.push(JSON.parse(ids) as string[])
			shareTitles.push(title)
			done(JSON.stringify({ data: null }))
		}
	}
	shareCalls.length = 0
	shareTitles.length = 0
	removeCalls.length = 0

	try {
		const homeRouter = createRouter({
			routeTree,
			history: createMemoryHistory({ initialEntries: ["/"] }),
			isServer: false
		})
		const { container, findByText, queryByText, unmount } = render(
			<RouterProvider router={homeRouter} />
		)
		const find = (selector: string) => {
			const element = container.querySelector(selector)
			if (!element) throw new Error(`${selector} not found`)
			return element
		}
		await waitFor(() =>
			expect(find("list").getAttribute("update-list-info")).toContain("doc-2")
		)
		// The list only builds the items the engine asks it for.
		act(() => {
			elementTree.enterListItemAtIndex(find("list") as never, 1)
			elementTree.enterListItemAtIndex(find("list") as never, 2)
		})
		const rows = () => container.querySelectorAll(".row-wrap")
		const row = (index: number) => {
			const element = rows()[index]
			if (!element) throw new Error(`Row ${index} not found`)
			return element
		}

		fireEvent.longpress(row(0))
		expect(await findByText("1 selected")).toBeInTheDocument()
		expect(container.querySelector('[accessibility-label="Scan"]')).toBeNull()

		// While selecting, a tap adds to the selection instead of opening.
		fireEvent.tap(row(1))
		expect(await findByText("2 selected")).toBeInTheDocument()
		fireEvent.tap(find('[accessibility-label="Share selected as PDF"]'))
		await waitFor(() => expect(queryByText("2 selected")).toBeNull())
		expect(shareCalls).toEqual([["doc-1", "doc-2"]])
		expect(shareTitles).toEqual(["2 documents"])

		fireEvent.longpress(row(0))
		fireEvent.tap(find('[accessibility-label="Select all"]'))
		expect(await findByText("2 selected")).toBeInTheDocument()
		fireEvent.tap(find('[accessibility-label="Delete selected"]'))
		expect(await findByText("Delete 2 documents?")).toBeInTheDocument()
		fireEvent.tap(find('[accessibility-label="Delete"]'))
		expect(await findByText("No scans yet")).toBeInTheDocument()
		expect(removeCalls).toEqual(["doc-1", "doc-2"])
		unmount()
	} finally {
		native.NyxDocs.list = reply([])
		native.NyxExport = previousExport
	}
})

test("filterFiles matches document names case-insensitively", () => {
	const summary = (id: string, name: string): DocSummary => ({
		id,
		name,
		updatedAt: 0,
		pageCount: 1,
		thumbnail: "",
		firstPage: null
	})
	const files = [summary("a", "Alpha scan"), summary("b", "Beta scan")]
	const ids = (list: DocSummary[]) => list.map((file) => file.id)

	expect(ids(filterFiles(files, ""))).toEqual(["a", "b"])
	expect(ids(filterFiles(files, "  ALP "))).toEqual(["a"])
	expect(ids(filterFiles(files, "scan"))).toEqual(["a", "b"])
	expect(filterFiles(files, "zzz")).toEqual([])
	// Callers get their own array, never the list they passed in.
	expect(filterFiles(files, "")).not.toBe(files)
})

test("export page exports and edits from its action bar", async () => {
	exportCalls.length = 0
	heldRenders = null
	const replyExport =
		(kind: string, folder: string | null) =>
		(_name: string, _pages: string, done: (reply: string) => void) => {
			exportCalls.push(kind)
			done(JSON.stringify({ data: folder }))
		}
	const native = (
		globalThis as unknown as {
			NativeModules: { NyxExport?: Record<string, unknown> }
		}
	).NativeModules
	native.NyxExport = {
		share: replyExport("share", null),
		toPdf: replyExport("toPdf", "Download/NyxScanner"),
		toGallery: replyExport("toGallery", "Pictures/NyxScanner")
	}
	useScanSession.getState().open({
		id: "doc-export",
		name: "Export doc",
		createdAt: 0,
		pages: [makePage("exp-a")]
	})
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ["/export"] }),
		isServer: false
	})
	const { container, findByText, unmount } = render(
		<RouterProvider router={router} />
	)
	await findByText("Export doc")

	const save = () => {
		const target = container.querySelector(
			'[accessibility-label="Save to device"]'
		)
		if (!target) throw new Error("Save button not found")
		fireEvent.tap(target)
	}
	save()
	fireEvent.tap(await findByText("Export as PDF"))
	expect(
		await findByText("PDF saved to Download/NyxScanner")
	).toBeInTheDocument()
	save()
	fireEvent.tap(await findByText("Export as Image"))
	expect(await findByText("Saved to Pictures/NyxScanner")).toBeInTheDocument()
	fireEvent.tap(await findByText("Share PDF"))
	await waitFor(() =>
		expect(exportCalls).toEqual(["toPdf", "toGallery", "share"])
	)

	const edit = container.querySelector('[accessibility-label="Edit"]')
	if (!edit) throw new Error("Edit button not found")
	fireEvent.tap(edit)
	await waitFor(() => expect(router.state.location.pathname).toBe("/filter"))
	unmount()
})

test("export page back returns to the file list", async () => {
	heldRenders = null
	useScanSession.getState().open({
		id: "doc-export",
		name: "Export doc",
		createdAt: 0,
		pages: [makePage("exp-a")]
	})
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ["/export"] }),
		isServer: false
	})
	const { container, findByText, unmount } = render(
		<RouterProvider router={router} />
	)
	await findByText("Export doc")

	const back = container.querySelector('[accessibility-label="Back"]')
	if (!back) throw new Error("back button not found")
	fireEvent.tap(back)

	await waitFor(() => expect(router.state.location.pathname).toBe("/"))
	unmount()
})

test("restoreFile reinserts a rolled-back delete at its old index", () => {
	const summary = (id: string): DocSummary => ({
		id,
		name: id,
		updatedAt: 0,
		pageCount: 1,
		thumbnail: "",
		firstPage: null
	})
	const [a, b, c] = [summary("a"), summary("b"), summary("c")]
	const ids = (list: DocSummary[]) => list.map((file) => file.id)

	expect(ids(restoreFile([a, c], b, 1))).toEqual(["a", "b", "c"])
	// Past the end (rows were removed meanwhile) clamps to the end.
	expect(ids(restoreFile([a, c], b, 99))).toEqual(["a", "c", "b"])
	expect(ids(restoreFile([a, c], b, -1))).toEqual(["b", "a", "c"])
	// Already present: unchanged, same array.
	const all = [a, b, c]
	expect(restoreFile(all, b, 1)).toBe(all)
	expect(ids(restoreFile([], a, 0))).toEqual(["a"])
})

test("deleting the last page deletes the saved document", async () => {
	removeCalls.length = 0
	heldRenders = null
	useScanSession.getState().open({
		id: "doc-last",
		name: "Last page",
		createdAt: 0,
		pages: [makePage("only")]
	})
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ["/filter"] }),
		isServer: false
	})
	const { container, findByText, unmount } = render(
		<RouterProvider router={router} />
	)
	await findByText("Last page")

	const tap = (label: string) => {
		const target = container.querySelector(`[accessibility-label="${label}"]`)
		if (!target) throw new Error(`${label} button not found`)
		fireEvent.tap(target)
	}
	tap("Delete page")
	await findByText("Delete the last page and this scan?")
	tap("Delete")

	await waitFor(() => expect(router.state.location.pathname).toBe("/"))
	expect(removeCalls).toEqual(["doc-last"])
	unmount()
})

test("a new scan is named with a 12-hour time", () => {
	expect(defaultName(new Date(2026, 11, 13, 0, 15))).toBe(
		"Scan 2026-12-13 12:15 AM"
	)
	expect(defaultName(new Date(2026, 11, 13, 13, 5))).toBe(
		"Scan 2026-12-13 01:05 PM"
	)
})

test("reordering pages keeps the shown page and marks the scan unsaved", () => {
	useScanSession.getState().open({
		id: "doc-order",
		name: "Order",
		createdAt: 0,
		pages: ["a", "b", "c"].map(makePage)
	})
	useScanSession.getState().reorder(["a", "b", "c"])
	expect(useScanSession.getState().dirty).toBe(false)

	useScanSession.getState().reorder(["c", "a", "b"])
	const { pages, index, dirty } = useScanSession.getState()
	expect(pages.map((page) => page.id)).toEqual(["c", "a", "b"])
	expect(index).toBe(1)
	expect(dirty).toBe(true)
})
