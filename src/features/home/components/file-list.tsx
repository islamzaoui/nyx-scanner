import { List, type SwipeActionRef } from "@lynx-js/lynx-ui"
import { useCallback, useRef } from "@lynx-js/react"

import { Skeleton } from "@/lib/components/ui/skeleton"
import { useT } from "@/lib/i18n"
import { useHomeStore, useVisibleFiles } from "../store"
import { EmptyState } from "./empty-state"
import { FileItem } from "./file-item"

export function FileList() {
	const loaded = useHomeStore((state) => state.files !== null)
	const visible = useVisibleFiles()
	const swipeRows = useRef(new Map<string, SwipeActionRef>())
	/** Rows swiped since the last selection, which may still be open. */
	const swiped = useRef(new Set<string>())

	// Stable, as they are props of every memoized row.
	const register = useCallback((id: string, row: SwipeActionRef | null) => {
		"background only"
		if (row) swipeRows.current.set(id, row)
		else swipeRows.current.delete(id)
	}, [])
	const markSwiped = useCallback((id: string) => {
		"background only"
		swiped.current.add(id)
	}, [])
	const closeSwiped = useCallback(() => {
		"background only"
		for (const row of swiped.current) {
			swipeRows.current.get(row)?.closeActionArea(false)
		}
		swiped.current.clear()
	}, [])

	if (!loaded) {
		return (
			<view className="fill home-loading fade-in-late">
				<Skeleton className="skeleton--row" />
				<Skeleton className="skeleton--row" />
				<Skeleton className="skeleton--row" />
			</view>
		)
	}

	if (visible.length === 0) return <NoFiles />

	return (
		<List
			className="fill fade-in"
			style={{ width: "100%" }}
			listId="files"
			listType="single"
			spanCount={1}
			scrollOrientation="vertical"
		>
			{/* Lets the first row start below the bar it scrolls under. */}
			<list-item key="top-space" item-key="top-space">
				<view className="list-space" />
			</list-item>
			{visible.map((file) => (
				<list-item key={file.id} item-key={file.id} className="file-item">
					<FileItem
						file={file}
						register={register}
						onSwiped={markSwiped}
						closeSwiped={closeSwiped}
					/>
				</list-item>
			))}
		</List>
	)
}

/** Reads the query itself, so typing re-renders the list only when its rows change. */
function NoFiles() {
	const t = useT()
	const query = useHomeStore((state) => state.query.trim())

	return query ? (
		<EmptyState
			icon="search"
			title={t("home.noResults", { query })}
			hint={t("home.noResultsHint")}
		/>
	) : (
		<EmptyState icon="pdf" title={t("home.empty")} hint={t("home.emptyHint")} />
	)
}
