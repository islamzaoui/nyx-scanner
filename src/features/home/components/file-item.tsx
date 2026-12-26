import { SwipeAction, type SwipeActionRef } from "@lynx-js/lynx-ui"
import { memo } from "@lynx-js/react"

import { Icon } from "@/lib/components/icon"
import type { DocSummary } from "@/lib/native"
import { useColors } from "@/lib/theme"
import { useHomeStore, useSelecting } from "../store"
import { FileRow } from "./file-row"

interface FileItemProps {
	file: DocSummary
	/** Hands over the row's swipe handle, or null when it unmounts. */
	register: (id: string, row: SwipeActionRef | null) => void
	onSwiped: (id: string) => void
	closeSwiped: () => void
}

/**
 * A document row: tap opens it, long press selects it, a swipe reveals delete.
 * Memoized and reading its own selection, so selecting one document or
 * receiving one thumbnail re-renders that row alone.
 */
export const FileItem = memo(function FileItem({
	file,
	register,
	onSwiped,
	closeSwiped
}: FileItemProps) {
	const colors = useColors()
	const selecting = useSelecting()
	const checked = useHomeStore((state) => state.selected.has(file.id))
	const toggle = useHomeStore((state) => state.toggle)
	const openFile = useHomeStore((state) => state.openFile)
	const askDelete = useHomeStore((state) => state.askDelete)

	return (
		<SwipeAction
			ref={(row: SwipeActionRef | null) => register(file.id, row)}
			className="swipe"
			swipeActionId={file.id}
			enableSwipe={!selecting}
			onSwipeEnd={() => onSwiped(file.id)}
			displayArea={
				<view
					className="row-wrap"
					bindtap={() => (selecting ? toggle(file.id) : openFile(file.id))}
					bindlongpress={() => {
						// A row left swiped open would keep its delete button showing.
						closeSwiped()
						toggle(file.id)
					}}
				>
					<FileRow file={file} selecting={selecting} checked={checked} />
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
	)
})
