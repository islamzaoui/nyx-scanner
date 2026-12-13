import { createFileRoute } from "@tanstack/react-router"
import { FilterBar } from "@/features/filter/components/filter-bar"
import { FilterPager } from "@/features/filter/components/filter-pager"
import { FilterPrompts } from "@/features/filter/components/filter-prompts"
import { FilterStrip } from "@/features/filter/components/filter-strip"
import { FilterToolbar } from "@/features/filter/components/filter-toolbar"
import { FilterZoom } from "@/features/filter/components/filter-zoom"
import { useFilterStore } from "@/features/filter/store"
import { Screen } from "@/lib/components/ui/screen"
import { useBack } from "@/lib/hooks/use-back"
import { useResetOnLeave } from "@/lib/hooks/use-reset-on-leave"

export const Route = createFileRoute("/filter")({
	component: FilterScreen
})

function FilterScreen() {
	const { back, reset } = useFilterStore.getState()
	useBack(back)
	useResetOnLeave(reset)

	return (
		<Screen depth={3}>
			<FilterBar />
			<FilterPager />
			<FilterStrip />
			<FilterToolbar />
			<FilterPrompts />
			<FilterZoom />
		</Screen>
	)
}
