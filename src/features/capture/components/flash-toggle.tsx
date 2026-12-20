import { Icon } from "@/lib/components/icon"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { FLASH_MODES } from "../constants"
import { useCaptureStore } from "../store"

export function FlashToggle() {
	const t = useT()
	const flash = useCaptureStore((state) => state.flash)
	const cycleFlash = useCaptureStore((state) => state.cycleFlash)
	const mode =
		FLASH_MODES.find((item) => item.value === flash) ?? FLASH_MODES[0]
	const label = mode.label(t)

	return (
		<view
			className="chip"
			accessibility-element={true}
			accessibility-label={t("capture.flash", { mode: label })}
			bindtap={cycleFlash}
		>
			{/* Keyed by mode, so each change remounts it and replays the swap. */}
			<view key={mode.value} className="chip__face swap-in">
				<view className="btn__icon">
					<Icon name={mode.icon} size={18} color={mode.color} />
				</view>
				<Text>{label}</Text>
			</view>
		</view>
	)
}
