import { useCallback, useEffect, useRef, useState } from "@lynx-js/react"

import {
	images,
	NEIGHBOUR_PREVIEW_SIDE,
	type Page,
	PREVIEW_SIDE
} from "@/lib/native"

export const renderKey = (page: Page) =>
	`${page.id}:${page.filter}:${page.rotation}:${page.quad.join()}`

/**
 * Pages in render-priority order: the focused page first, then the page after
 * and before it (the swipe targets), then everything else in document order.
 */
export function priorityPages(pages: Page[], focusIndex?: number): Page[] {
	if (focusIndex === undefined || pages.length === 0) return pages
	const focus = Math.min(Math.max(focusIndex, 0), pages.length - 1)
	const order = [focus]
	if (focus + 1 < pages.length) order.push(focus + 1)
	if (focus - 1 >= 0) order.push(focus - 1)
	for (let at = 0; at < pages.length; at++) {
		if (!order.includes(at)) order.push(at)
	}
	return order.map((at) => pages[at] as Page)
}

export interface Renders {
	/** Rendered preview files for requested pages, keyed by `renderKey`. */
	renders: Record<string, string>
	/** Keys whose render is still in flight (or not yet started settling). */
	pending: ReadonlySet<string>
}

/**
 * Previews rendered earlier in this session, across screens.
 *
 * Navigating filter → crop → filter remounts this hook, which used to throw
 * away every rendered preview: the page went blank (and the pager's
 * keep-the-previous-image fallback with it) until the new render landed.
 * Seeding from this cache keeps the pre-crop image on screen while the
 * recropped one renders. Keys include the quad, so stale crops never match.
 */
const renderCache = new Map<string, { path: string; size: number }>()
const RENDER_CACHE_LIMIT = 512

/**
 * Rendered previews for `pages`, rendered focused-page-first.
 *
 * With a focus index only the focused page and the two pages either side of
 * it are ever requested (swiping to a new page shifts the requested set).
 * The extra page of lead time lets neighbour previews finish rendering and
 * decoding while the UI is at rest, instead of landing mid-swipe; neighbours
 * render at a smaller size until focused, which keeps their render/decode
 * cost (and the CPU saturation that hitches swipes) down. Rendering
 * every page also meant render completions kept landing — and re-rendering
 * the pager — while the user was swiping, which is exactly when the UI must
 * stay free. Without a focus index every page is requested.
 */
export function useRenders(pages: Page[], focusIndex?: number): Renders {
	const [renders, setRenders] = useState<Record<string, string>>(() => {
		const seeded: Record<string, string> = {}
		for (const [key, entry] of renderCache) seeded[key] = entry.path
		return seeded
	})
	const [pending, setPending] = useState<ReadonlySet<string>>(new Set())
	const requested = useRef(new Set<string>())
	/** Largest preview size stored per render key (upgrades win over stale small ones). */
	const storedSize = useRef(
		new Map(Array.from(renderCache, ([key, entry]) => [key, entry.size]))
	)
	/** In-flight request count per render key, for the pending set. */
	const inflight = useRef(new Map<string, number>())
	/** The render wanted for each key right now, for retrying dropped ones. */
	const wanted = useRef(new Map<string, { page: Page; maxSide: number }>())
	const mounted = useRef(true)

	useEffect(() => {
		mounted.current = true
		return () => {
			mounted.current = false
		}
	}, [])

	const request = useCallback((page: Page, maxSide: number) => {
		"background only"
		const key = renderKey(page)
		const id = `${key}@${maxSide}`
		if (requested.current.has(id)) return
		requested.current.add(id)
		inflight.current.set(key, (inflight.current.get(key) ?? 0) + 1)
		setPending((all) => {
			if (all.has(key)) return all
			const next = new Set(all)
			next.add(key)
			return next
		})
		const settle = () => {
			const left = (inflight.current.get(key) ?? 1) - 1
			if (left > 0) inflight.current.set(key, left)
			else inflight.current.delete(key)
			if (left > 0 || !mounted.current) return
			setPending((all) => {
				if (!all.has(key)) return all
				const next = new Set(all)
				next.delete(key)
				return next
			})
		}
		images.render(page, maxSide).then(
			(path) => {
				if (!path) {
					// Native dropped this render (superseded). Forget it and,
					// if the key is still wanted, ask again right away instead
					// of leaving a blank page until pages/focus next change.
					requested.current.delete(id)
					settle()
					const again = wanted.current.get(key)
					if (again && mounted.current) {
						request(again.page, again.maxSide)
					}
					return
				}
				if (maxSide >= (storedSize.current.get(key) ?? 0)) {
					storedSize.current.set(key, maxSide)
					renderCache.set(key, { path, size: maxSide })
					while (renderCache.size > RENDER_CACHE_LIMIT) {
						const oldest = renderCache.keys().next().value
						if (oldest === undefined) break
						renderCache.delete(oldest)
					}
					if (mounted.current) {
						setRenders((all) =>
							all[key] === path ? all : { ...all, [key]: path }
						)
					}
				}
				settle()
			},
			(error) => {
				// Forget it so the next pages/focus change retries the render.
				requested.current.delete(id)
				console.error(error)
				settle()
			}
		)
	}, [])

	useEffect(() => {
		const ordered = priorityPages(pages, focusIndex)
		wanted.current.clear()
		const want = (page: Page, maxSide: number) => {
			wanted.current.set(renderKey(page), { page, maxSide })
			request(page, maxSide)
		}
		if (focusIndex === undefined) {
			for (const page of ordered) want(page, PREVIEW_SIDE)
			return
		}
		const focus = Math.min(
			Math.max(focusIndex, 0),
			Math.max(pages.length - 1, 0)
		)
		for (const page of ordered) {
			const distance = Math.abs(pages.indexOf(page) - focus)
			if (distance > 2) continue
			want(page, distance === 0 ? PREVIEW_SIDE : NEIGHBOUR_PREVIEW_SIDE)
		}
	}, [pages, focusIndex, request])

	return { renders, pending }
}
