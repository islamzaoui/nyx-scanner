import { FlashToggle } from "@/features/capture/components/flash-toggle"
import { ModeSwitch } from "@/features/capture/components/mode-switch"
import { ShutterRow } from "@/features/capture/components/shutter-row"
import { Viewfinder } from "@/features/capture/components/viewfinder"
import { useCaptureStore } from "@/features/capture/store"
import { Tool } from "@/lib/components/tool"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { useBack } from "@/lib/hooks/use-back"
import { useResetOnLeave } from "@/lib/hooks/use-reset-on-leave"
import { useT } from "@/lib/i18n"

// Actions never change. Read outside the component: React Compiler skips
// components that touch a store hook without calling it.
const { close, reset } = useCaptureStore.getState()

export function CaptureScreen() {
	const t = useT()
	useBack(close)
	useResetOnLeave(reset)

	return (
		<Screen depth={1}>
			<Bar>
				<Tool icon="close" name={t("common.close")} onClick={close} />
				<view className="fill" />
				<FlashToggle />
				<view className="actions__gap" />
			</Bar>
			<Viewfinder />
			<ModeSwitch />
			<ShutterRow />
		</Screen>
	)
}
