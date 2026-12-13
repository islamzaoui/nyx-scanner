import { Icon } from "@/lib/components/icon"
import { Text } from "@/lib/components/ui/text"
import { FLASH_MODES } from "../constants"
import { useCaptureStore } from "../store"

export function FlashToggle() {
	const flash = useCaptureStore((state) => state.flash)
	const cycleFlash = useCaptureStore((state) => state.cycleFlash)
	const mode =
		FLASH_MODES.find((item) => item.value === flash) ?? FLASH_MODES[0]

	return (
		<view
			className="chip"
			accessibility-element={true}
			accessibility-label={`Flash ${mode.label}`}
			bindtap={cycleFlash}
		>
			<view className="btn__icon">
				<Icon name={mode.icon} size={18} color={mode.color} />
			</view>
			<Text>{mode.label}</Text>
		</view>
	)
}
