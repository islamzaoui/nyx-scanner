import {
	type SortableData,
	SortableItem,
	SortableItemArea,
	SortableRoot
} from "@lynx-js/lynx-ui"

import { Icon } from "@/lib/components/icon"
import { Skeleton } from "@/lib/components/ui/skeleton"
import { Text } from "@/lib/components/ui/text"
import { renderKey, useRenders } from "@/lib/hooks/use-renders"
import { useT } from "@/lib/i18n"
import { fileUri, type Page } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"

/** The pages, each dragged by its handle; the new order is kept on drop. */
export function PageSortList() {
	const t = useT()
	const pages = useScanSession((state) => state.pages)
	const reorder = useScanSession((state) => state.reorder)
	const { renders } = useRenders(pages)

	const data: SortableData<Page>[] = pages.map((page) => ({
		dataItem: page,
		getSortingKey: () => page.id
	}))

	const onSortEnd = (sorted: SortableData<Page>[]) => {
		"background only"
		reorder(sorted.map((item) => item.dataItem.id))
	}

	return (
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
									{t("reorder.page", {
										number:
											pages.findIndex(
												(page) => page.id === item.getSortingKey()
											) + 1
									})}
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
	)
}
