import type { TFunction } from "i18next"

import type { IconName } from "@/lib/components/icon"
import type { FlashMode } from "@/lib/native"
import type { CaptureMode } from "@/lib/store/scan-session"
import { overlayColors as colors } from "@/lib/theme"

// Labels are functions of `t`, so each key is a literal the extractor can find.

export const MODES: { value: CaptureMode; label: (t: TFunction) => string }[] =
	[
		{ value: "single", label: (t) => t("capture.single") },
		{ value: "batch", label: (t) => t("capture.batch") }
	]

export const FLASH_MODES: {
	value: FlashMode
	label: (t: TFunction) => string
	icon: IconName
	color: string
}[] = [
	{
		value: "off",
		label: (t) => t("capture.flashOff"),
		icon: "flashOff",
		color: colors.onSurface
	},
	{
		value: "auto",
		label: (t) => t("capture.flashAuto"),
		icon: "flashAuto",
		color: colors.primary
	},
	{
		value: "on",
		label: (t) => t("capture.flashOn"),
		icon: "flash",
		color: colors.primary
	},
	{
		value: "torch",
		label: (t) => t("capture.flashTorch"),
		icon: "torch",
		color: colors.primary
	}
]
