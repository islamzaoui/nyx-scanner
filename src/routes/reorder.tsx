import { createFileRoute } from "@tanstack/react-router"
import { closeReorder } from "@/features/reorder/actions"
import { PageSortList } from "@/features/reorder/components/page-sort-list"
import { Tool } from "@/lib/components/tool"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"
import { useT } from "@/lib/i18n"

export const Route = createFileRoute("/reorder")({
	component: ReorderScreen
})

function ReorderScreen() {
	const t = useT()
	useBack(closeReorder)

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" name={t("common.back")} onClick={closeReorder} />
				<view className="appbar__title">
					<Text>{t("reorder.title")}</Text>
				</view>
			</Bar>
			<Text className="reorder-hint dim">{t("reorder.hint")}</Text>
			<PageSortList />
		</Screen>
	)
}
