import { memo } from "@lynx-js/react"
import { clsx } from "clsx"

import { Icon } from "@/lib/components/icon"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { overlayColors as colors } from "@/lib/theme"
import { useFilterStore } from "../store"

export const CompareChip = memo(function CompareChip() {
	const t = useT()
	const comparing = useFilterStore((state) => state.comparing)
	const startCompare = useFilterStore((state) => state.startCompare)
	const stopCompare = useFilterStore((state) => state.stopCompare)

	return (
		<view
			className={clsx("chip", comparing && "chip--on")}
			bindtouchstart={startCompare}
			bindtouchend={stopCompare}
			bindtouchcancel={stopCompare}
		>
			<view className="btn__icon">
				<Icon
					name="compare"
					size={16}
					color={comparing ? colors.onPrimary : colors.onSurface}
				/>
			</view>
			<Text>{t("filter.compare")}</Text>
		</view>
	)
})
