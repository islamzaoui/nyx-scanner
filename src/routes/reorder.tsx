import { createFileRoute } from "@tanstack/react-router"
import { closeReorder } from "@/features/reorder/actions"
import { PageSortList } from "@/features/reorder/components/page-sort-list"
import { Tool } from "@/lib/components/tool"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"

export const Route = createFileRoute("/reorder")({
	component: ReorderScreen
})

function ReorderScreen() {
	useBack(closeReorder)

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" onClick={closeReorder} />
				<view className="appbar__title">
					<Text>Reorder pages</Text>
				</view>
			</Bar>
			<Text className="reorder-hint dim">Drag a handle to move its page</Text>
			<PageSortList />
		</Screen>
	)
}
