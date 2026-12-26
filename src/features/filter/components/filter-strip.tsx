import { Button as Pressable, ScrollView } from "@lynx-js/lynx-ui"
import { clsx } from "clsx"

import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { FILTERS } from "../constants"
import { useFilterStore } from "../store"

/** The filter choices for the shown page, each drawn as a sample sheet. */
export function FilterStrip() {
	return (
		<ScrollView
			className="filters"
			scrollOrientation="horizontal"
			scrollviewId="filters"
		>
			{FILTERS.map((filter) => (
				<FilterOption
					key={filter.name}
					name={filter.name}
					label={filter.label}
				/>
			))}
		</ScrollView>
	)
}

/** Knows only whether it is the current one, so a change re-renders two of them. */
function FilterOption({ name, label }: (typeof FILTERS)[number]) {
	const t = useT()
	const on = useScanSession(
		(state) => state.pages[state.index]?.filter === name
	)
	const setFilter = useFilterStore((state) => state.setFilter)

	return (
		<Pressable className="filter" onClick={() => setFilter(name)}>
			<view className={clsx("filter__frame", on && "filter__frame--on")}>
				<view className={`filter__paper paper-${name}`}>
					<view className="filter__ink" />
					<view className="filter__ink" />
					<view className="filter__ink filter__ink--short" />
				</view>
			</view>
			<Text className={clsx("filter__label", on && "filter__label--on")}>
				{label(t)}
			</Text>
		</Pressable>
	)
}
