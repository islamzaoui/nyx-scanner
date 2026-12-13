import { clsx } from "clsx"

import { Text } from "@/lib/components/ui/text"
import { useScanSession } from "@/lib/store/scan-session"
import { MODES } from "../constants"

/** Single or batch capture; hidden while retaking a page. */
export function ModeSwitch() {
	const mode = useScanSession((state) => state.mode)
	const retaking = useScanSession((state) => state.replacing !== null)
	const setMode = useScanSession((state) => state.setMode)

	return (
		<view className="modes">
			{retaking
				? null
				: MODES.map((option) => (
						<view
							key={option.value}
							className={clsx(
								"modes__item center",
								mode === option.value && "modes__item--on"
							)}
							bindtap={() => setMode(option.value)}
						>
							<Text>{option.label}</Text>
						</view>
					))}
		</view>
	)
}
