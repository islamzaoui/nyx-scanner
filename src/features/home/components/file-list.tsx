import { List, SwipeAction, type SwipeActionRef } from "@lynx-js/lynx-ui"
import { useRef } from "@lynx-js/react"

import { Icon } from "@/lib/components/icon"
import { Skeleton } from "@/lib/components/ui/skeleton"
import { useT } from "@/lib/i18n"
import { useColors } from "@/lib/theme"
import { useHomeStore, useSelecting, useVisibleFiles } from "../store"
import { EmptyState } from "./empty-state"
import { FileRow } from "./file-row"

export function FileList() {
	const t = useT()
	const colors = useColors()
	const loaded = useHomeStore((state) => state.files !== null)
	const query = useHomeStore((state) => state.query.trim())
	const selected = useHomeStore((state) => state.selected)
	const toggle = useHomeStore((state) => state.toggle)
	const openFile = useHomeStore((state) => state.openFile)
	const askDelete = useHomeStore((state) => state.askDelete)
	const visible = useVisibleFiles()
	const selecting = useSelecting()
	const swipeRows = useRef(new Map<string, SwipeActionRef>())
	/** Rows swiped since the last selection, which may still be open. */
	const swiped = useRef(new Set<string>())

	const select = (id: string) => {
		"background only"
		// A row left swiped open would keep its delete button showing.
		for (const row of swiped.current) {
			swipeRows.current.get(row)?.closeActionArea(false)
		}
		swiped.current.clear()
		toggle(id)
	}

	if (!loaded) {
		return (
			<view className="fill home-loading fade-in-late">
				<Skeleton className="skeleton--row" />
				<Skeleton className="skeleton--row" />
				<Skeleton className="skeleton--row" />
			</view>
		)
	}

	if (visible.length === 0) {
		return query ? (
			<EmptyState
				icon="search"
				title={t("home.noResults", { query })}
				hint={t("home.noResultsHint")}
			/>
		) : (
			<EmptyState
				icon="pdf"
				title={t("home.empty")}
				hint={t("home.emptyHint")}
			/>
		)
	}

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
					<SwipeAction
						ref={(row: SwipeActionRef | null) => {
							if (row) swipeRows.current.set(file.id, row)
							else swipeRows.current.delete(file.id)
						}}
						className="swipe"
						swipeActionId={file.id}
						enableSwipe={!selecting}
						onSwipeEnd={() => swiped.current.add(file.id)}
						displayArea={
							<view
								className="row-wrap"
								bindtap={() =>
									selecting ? toggle(file.id) : openFile(file.id)
								}
								bindlongpress={() => select(file.id)}
							>
								<FileRow
									file={file}
									selecting={selecting}
									checked={selected.has(file.id)}
								/>
							</view>
						}
						actionArea={
							<view
								className="swipe__delete center"
								bindtap={() => askDelete([file])}
							>
								<Icon name="trash" color={colors.onDanger} />
							</view>
						}
					/>
				</list-item>
			))}
		</List>
	)
}
