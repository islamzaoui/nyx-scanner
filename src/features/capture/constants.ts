import type { IconName } from "@/lib/components/icon"
import type { FlashMode } from "@/lib/native"
import type { CaptureMode } from "@/lib/store/scan-session"
import { overlayColors as colors } from "@/lib/theme"

export const MODES: { value: CaptureMode; label: string }[] = [
	{ value: "single", label: "Single" },
	{ value: "batch", label: "Batch" }
]

export const FLASH_MODES: {
	value: FlashMode
	label: string
	icon: IconName
	color: string
}[] = [
	{ value: "off", label: "Off", icon: "flashOff", color: colors.onSurface },
	{ value: "auto", label: "Auto", icon: "flashAuto", color: colors.primary },
	{ value: "on", label: "On", icon: "flash", color: colors.primary },
	{ value: "torch", label: "Torch", icon: "torch", color: colors.primary }
]
