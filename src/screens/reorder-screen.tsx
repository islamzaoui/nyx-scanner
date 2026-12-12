import {
	type SortableData,
	SortableItem,
	SortableItemArea,
	SortableRoot
} from "@lynx-js/lynx-ui"
import { useCallback, useMemo } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"

import { Icon } from "@/lib/components/icon"
import { Tool } from "@/lib/components/tool"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Skeleton } from "@/lib/components/ui/skeleton"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"
import { renderKey, useRenders } from "@/lib/hooks/use-renders"
import { fileUri, type Page } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"

export function ReorderScreen() {
	const navigate = useNavigate()
	const pages = useScanSession((state) => state.pages)
	const { renders } = useRenders(pages)

	const back = () => {
		"background only"
		navigate({ to: "/filter" })
	}
	useBack(back)

	const data = useMemo<SortableData<Page>[]>(
		() =>
			pages.map((page) => ({
				dataItem: page,
				getSortingKey: () => page.id
			})),
		[pages]
	)

	const onSortEnd = useCallback((sorted: SortableData<Page>[]) => {
		"background only"
		useScanSession.getState().reorder(sorted.map((item) => item.dataItem.id))
	}, [])

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" onClick={back} />
				<view className="appbar__title">
					<Text>Reorder pages</Text>
				</view>
			</Bar>
			<Text className="reorder-hint dim">Drag a handle to move its page</Text>

			<view className="fill">
				<SortableRoot
					data={data}
					onSortEnd={onSortEnd}
					as="ScrollView"
					scrollableClassName="reorder-scroll"
					scrollableContentClassName="reorder-list"
				>
					{(item) => {
						const shown = renders[renderKey(item.dataItem)]
						return (
							<SortableItem
								key={item.getSortingKey()}
								sortingKey={item.getSortingKey()}
								as="DraggableRoot"
								className="reorder-item"
							>
								<view className="reorder-row">
									{shown ? (
										<image
											className="reorder-thumb"
											mode="aspectFit"
											src={fileUri(shown)}
										/>
									) : (
										<Skeleton className="reorder-thumb" />
									)}
									{/* Numbered by the saved order, updated on drop. */}
									<Text className="reorder-label">
										{`Page ${pages.findIndex((page) => page.id === item.getSortingKey()) + 1}`}
									</Text>
									<SortableItemArea className="reorder-handle">
										<Icon name="drag" />
									</SortableItemArea>
								</view>
							</SortableItem>
						)
					}}
				</SortableRoot>
			</view>
		</Screen>
	)
}
