import { createFileRoute } from "@tanstack/react-router"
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

export const Route = createFileRoute("/capture")({
	component: CaptureScreen
})

function CaptureScreen() {
	const t = useT()
	const { close, reset } = useCaptureStore.getState()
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
