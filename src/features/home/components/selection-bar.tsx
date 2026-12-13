import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { Bar } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useHomeStore, useVisibleFiles } from "../store"

/** Covers the home bar rather than replacing it, so the search field keeps its text. */
export function SelectionBar() {
	const selected = useHomeStore((state) => state.selected)
	const clearSelection = useHomeStore((state) => state.clearSelection)
	const selectAll = useHomeStore((state) => state.selectAll)
	const visible = useVisibleFiles()
	const allPicked = visible.every((file) => selected.has(file.id))

	return (
		<Bar className="home-bar fade-in">
			<Tool icon="close" name="Cancel selection" onClick={clearSelection} />
			<view className="appbar__title">
				<Text>{`${selected.size} selected`}</Text>
			</view>
			<Button variant="text" label="Select all" onClick={selectAll}>
				<Text>{allPicked ? "Deselect all" : "Select all"}</Text>
			</Button>
		</Bar>
	)
}
