import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { Bar } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useAllSelected, useHomeStore } from "../store"

/** Covers the home bar rather than replacing it, so the search field keeps its text. */
export function SelectionBar() {
	const t = useT()
	const count = useHomeStore((state) => state.selected.size)
	const clearSelection = useHomeStore((state) => state.clearSelection)
	const selectAll = useHomeStore((state) => state.selectAll)
	const allPicked = useAllSelected()

	return (
		<Bar className="home-bar fade-in">
			<Tool
				icon="close"
				name={t("home.cancelSelection")}
				onClick={clearSelection}
			/>
			<view className="appbar__title">
				<Text>{t("home.selected", { count })}</Text>
			</view>
			<Button variant="text" label={t("home.selectAll")} onClick={selectAll}>
				<Text>{allPicked ? t("home.deselectAll") : t("home.selectAll")}</Text>
			</Button>
		</Bar>
	)
}
