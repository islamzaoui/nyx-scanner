import { Button as Pressable } from "@lynx-js/lynx-ui"

import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { Spinner } from "@/lib/components/ui/spinner"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { useCaptureStore } from "../store"

export function ShutterRow() {
	const t = useT()
	const busy = useCaptureStore((state) => state.busy)
	const shoot = useCaptureStore((state) => state.shoot)
	const importPhotos = useCaptureStore((state) => state.importPhotos)
	const done = useCaptureStore((state) => state.done)
	const count = useScanSession((state) => state.pages.length)
	const waiting = useScanSession((state) => state.incoming.length > 0)

	return (
		<view className="shutter-row">
			<view className="shutter-row__side center">
				<Tool
					icon="gallery"
					label={t("capture.import")}
					onClick={importPhotos}
				/>
			</view>
			<Pressable
				className="shutter center"
				onClick={shoot}
				buttonProps={{
					"accessibility-element": true,
					"accessibility-label": t("capture.takePhoto")
				}}
			>
				{busy ? <Spinner size="large" /> : <view className="shutter__core" />}
			</Pressable>
			<view className="shutter-row__side center">
				{waiting ? (
					<view className="pop">
						<Button onClick={done}>
							<Text>{t("capture.done", { pages: count })}</Text>
						</Button>
					</view>
				) : null}
			</view>
		</view>
	)
}
