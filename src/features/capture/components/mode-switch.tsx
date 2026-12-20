import { clsx } from "clsx"

import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { MODES } from "../constants"

/** Single or batch capture; hidden while retaking a page. */
export function ModeSwitch() {
	const t = useT()
	const mode = useScanSession((state) => state.mode)
	const retaking = useScanSession((state) => state.replacing !== null)
	const setMode = useScanSession((state) => state.setMode)

	return (
		<view className="modes">
			{retaking ? null : (
				<view className="modes__group">
					<view
						className={clsx(
							"modes__thumb",
							mode === "batch" && "modes__thumb--end"
						)}
					/>
					{MODES.map((option) => (
						<view
							key={option.value}
							className={clsx(
								"modes__item center",
								mode === option.value && "modes__item--on"
							)}
							bindtap={() => setMode(option.value)}
						>
							<Text>{option.label(t)}</Text>
						</view>
					))}
				</view>
			)}
		</view>
	)
}
