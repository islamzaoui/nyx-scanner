import { Button as Pressable } from "@lynx-js/lynx-ui"

import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { Spinner } from "@/lib/components/ui/spinner"
import { Text } from "@/lib/components/ui/text"
import { useScanSession } from "@/lib/store/scan-session"
import { useCaptureStore } from "../store"

export function ShutterRow() {
	const busy = useCaptureStore((state) => state.busy)
	const shoot = useCaptureStore((state) => state.shoot)
	const importPhotos = useCaptureStore((state) => state.importPhotos)
	const done = useCaptureStore((state) => state.done)
	const count = useScanSession((state) => state.pages.length)
	const waiting = useScanSession((state) => state.incoming.length > 0)

	return (
		<view className="shutter-row">
			<view className="shutter-row__side center">
				<Tool icon="gallery" label="Import" onClick={importPhotos} />
			</view>
			<Pressable
				className="shutter center"
				onClick={shoot}
				buttonProps={{
					"accessibility-element": true,
					"accessibility-label": "Take photo"
				}}
			>
				{busy ? <Spinner size="large" /> : <view className="shutter__core" />}
			</Pressable>
			<view className="shutter-row__side center">
				{waiting ? (
					<view className="pop">
						<Button onClick={done}>
							<Text>{`Done (${count})`}</Text>
						</Button>
					</view>
				) : null}
			</view>
		</view>
	)
}
