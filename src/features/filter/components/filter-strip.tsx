import { Button as Pressable, ScrollView } from "@lynx-js/lynx-ui"
import { clsx } from "clsx"

import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { FILTERS } from "../constants"
import { useFilterStore } from "../store"

/** The filter choices for the shown page, each drawn as a sample sheet. */
export function FilterStrip() {
	const t = useT()
	const current = useScanSession((state) => state.pages[state.index]?.filter)
	const setFilter = useFilterStore((state) => state.setFilter)

	return (
		<ScrollView
			className="filters"
			scrollOrientation="horizontal"
			scrollviewId="filters"
		>
			{FILTERS.map((filter) => {
				const on = current === filter.name
				return (
					<Pressable
						key={filter.name}
						className="filter"
						onClick={() => setFilter(filter.name)}
					>
						<view className={clsx("filter__frame", on && "filter__frame--on")}>
							<view className={`filter__paper paper-${filter.name}`}>
								<view className="filter__ink" />
								<view className="filter__ink" />
								<view className="filter__ink filter__ink--short" />
							</view>
						</view>
						<Text className={clsx("filter__label", on && "filter__label--on")}>
							{filter.label(t)}
						</Text>
					</Pressable>
				)
			})}
		</ScrollView>
	)
}
