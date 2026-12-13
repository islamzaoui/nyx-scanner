import { clsx } from "clsx"

import { Text } from "@/lib/components/ui/text"
import { useCaptureStore } from "../store"

export function Viewfinder() {
	const flash = useCaptureStore((state) => state.flash)
	const found = useCaptureStore((state) => state.found)
	const error = useCaptureStore((state) => state.error)
	const shots = useCaptureStore((state) => state.shots)
	const setFound = useCaptureStore((state) => state.setFound)
	const setError = useCaptureStore((state) => state.setError)

	return (
		<view className="stage stage--black">
			<nyx-camera
				id="camera"
				className="full"
				flash={flash}
				binddetect={(event) => setFound(event.detail.found)}
				binderror={(event) => setError(event.detail.message)}
			/>
			{shots > 0 ? (
				<view
					key={shots}
					className="overlay shot-flash"
					user-interaction-enabled={false}
				/>
			) : null}
			<view className="camera-status">
				<view className={clsx("chip", found && !error && "chip--on")}>
					<Text>{error || (found ? "Ready" : "Looking for a document…")}</Text>
				</view>
			</view>
		</view>
	)
}
