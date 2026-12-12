import { useEffect, useRef, useState } from "@lynx-js/react"

import { images, type Page } from "../native/index.js"

export const renderKey = (page: Page) =>
	`${page.id}:${page.filter}:${page.rotation}:${page.quad.join()}`

/** Rendered preview files for `pages`, keyed by `renderKey`. */
export function useRenders(pages: Page[]) {
	const [renders, setRenders] = useState<Record<string, string>>({})
	const requested = useRef(new Set<string>())

	useEffect(() => {
		for (const page of pages) {
			const key = renderKey(page)
			if (requested.current.has(key)) continue
			requested.current.add(key)
			images.render(page).then(
				(path) => setRenders((all) => ({ ...all, [key]: path })),
				(error) => {
					requested.current.delete(key)
					console.error(error)
				}
			)
		}
	}, [pages])

	return renders
}
