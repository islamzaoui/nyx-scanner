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

// Actions never change. Read outside the component: React Compiler skips
// components that touch a store hook without calling it.
const { back, reset } = useFilterStore.getState()

export function FilterScreen() {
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
