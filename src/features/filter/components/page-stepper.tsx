import { memo } from "@lynx-js/react"

import { Tool } from "@/lib/components/tool"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"

interface PageStepperProps {
	index: number
	count: number
	go: (to: number) => void
}

/** Previous, "2 / 5" and next; only the page count when there is one page. */
export const PageStepper = memo(function PageStepper({
	index,
	count,
	go
}: PageStepperProps) {
	const t = useT()
	return (
		<view className="stepper">
			{count > 1 ? (
				<>
					<Tool
						icon="left"
						name={t("filter.previous")}
						disabled={index <= 0}
						onClick={() => go(index - 1)}
					/>
					<Text>{`${index + 1} / ${count}`}</Text>
					<Tool
						icon="right"
						name={t("filter.next")}
						disabled={index >= count - 1}
						onClick={() => go(index + 1)}
					/>
				</>
			) : (
				<Text className="dim">{t("common.pages", { count: 1 })}</Text>
			)}
		</view>
	)
})
