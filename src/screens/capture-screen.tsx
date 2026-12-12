import { Button as Pressable } from "@lynx-js/lynx-ui"
import { useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"
import { clsx } from "clsx"

import { Icon, type IconName } from "@/lib/components/icon"
import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Spinner } from "@/lib/components/ui/spinner"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"
import { type FlashMode, images, invokeElement, type Page } from "@/lib/native"
import { type CaptureMode, useScanSession } from "@/lib/store/scan-session"

const MODES: { value: CaptureMode; label: string }[] = [
	{ value: "single", label: "Single" },
	{ value: "batch", label: "Batch" }
]

const FLASH_MODES: {
	value: FlashMode
	label: string
	icon: IconName
	color: string
}[] = [
	{ value: "off", label: "Off", icon: "flashOff", color: "#e2e4e3" },
	{ value: "auto", label: "Auto", icon: "flashAuto", color: "#4fdbc0" },
	{ value: "on", label: "On", icon: "flash", color: "#4fdbc0" },
	{ value: "torch", label: "Torch", icon: "torch", color: "#4fdbc0" }
]

export function CaptureScreen() {
	const navigate = useNavigate()
	const mode = useScanSession((state) => state.mode)
	const count = useScanSession((state) => state.pages.length)
	const waiting = useScanSession((state) => state.incoming.length)
	const retaking = useScanSession((state) => state.replacing !== null)
	const [flash, setFlash] = useState<FlashMode>("off")
	const [found, setFound] = useState(false)
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState("")
	/** Counts shutter presses, to replay the flash over the viewfinder. */
	const [shots, setShots] = useState(0)

	const close = () => {
		"background only"
		const session = useScanSession.getState()
		session.retake(null)
		if (session.incoming.length > 0) navigate({ to: "/transform" })
		else navigate({ to: session.pages.length > 0 ? "/filter" : "/" })
	}
	useBack(close)

	const cycleFlash = () => {
		"background only"
		setFlash((current) => {
			const at = FLASH_MODES.findIndex((mode) => mode.value === current)
			return FLASH_MODES[(at + 1) % FLASH_MODES.length]?.value ?? "off"
		})
	}
	const flashMode =
		FLASH_MODES.find((mode) => mode.value === flash) ?? FLASH_MODES[0]

	const take = (pages: () => Promise<Page[]>, finish: boolean) => {
		"background only"
		if (busy) return
		setBusy(true)
		setError("")
		pages().then(
			(added) => {
				useScanSession.getState().addPages(added)
				if (added.length > 0 && finish) navigate({ to: "/transform" })
				else setBusy(false)
			},
			(reason: Error) => {
				setError(reason.message)
				setBusy(false)
			}
		)
	}

	const shoot = () => {
		"background only"
		if (busy) return
		setShots((count) => count + 1)
		take(
			() =>
				invokeElement<{ page: string }>("camera", "takePhoto").then(
					(result) => [JSON.parse(result.page) as Page]
				),
			retaking || mode === "single"
		)
	}

	const importPhotos = () => {
		"background only"
		take(images.importImages, true)
	}

	return (
		<Screen depth={1}>
			<Bar>
				<Tool icon="close" onClick={close} />
				<view className="fill" />
				<view
					className="chip"
					accessibility-element={true}
					accessibility-label={`Flash ${flashMode.label}`}
					bindtap={cycleFlash}
				>
					<view className="btn__icon">
						<Icon name={flashMode.icon} size={18} color={flashMode.color} />
					</view>
					<Text>{flashMode.label}</Text>
				</view>
				<view className="actions__gap" />
			</Bar>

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
						<Text>
							{error || (found ? "Ready" : "Looking for a document…")}
						</Text>
					</view>
				</view>
			</view>

			<view className="modes">
				{retaking
					? null
					: MODES.map((option) => (
							<view
								key={option.value}
								className={clsx(
									"modes__item center",
									mode === option.value && "modes__item--on"
								)}
								bindtap={() => useScanSession.getState().setMode(option.value)}
							>
								<Text>{option.label}</Text>
							</view>
						))}
			</view>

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
					{waiting > 0 ? (
						<view className="pop">
							<Button onClick={() => navigate({ to: "/transform" })}>
								<Text>{`Done (${count})`}</Text>
							</Button>
						</view>
					) : null}
				</view>
			</view>
		</Screen>
	)
}
