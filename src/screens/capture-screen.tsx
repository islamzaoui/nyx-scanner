import { Button, Radio, RadioGroupRoot } from "@lynx-js/lynx-ui"
import { useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"

import { Tool } from "../lib/components/tool.js"
import { useBack } from "../lib/hooks/use-back.js"
import { images, invokeElement, type Page } from "../lib/native/index.js"
import { type CaptureMode, useScanSession } from "../lib/store/scan-session.js"

const MODES: { value: CaptureMode; label: string }[] = [
	{ value: "single", label: "Single" },
	{ value: "batch", label: "Batch" }
]

export function CaptureScreen() {
	const navigate = useNavigate()
	const mode = useScanSession((state) => state.mode)
	const count = useScanSession((state) => state.pages.length)
	const waiting = useScanSession((state) => state.incoming.length)
	const retaking = useScanSession((state) => state.replacing !== null)
	const [torch, setTorch] = useState(false)
	const [found, setFound] = useState(false)
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState("")

	const close = () => {
		"background only"
		const session = useScanSession.getState()
		session.retake(null)
		if (session.incoming.length > 0) navigate({ to: "/transform" })
		else navigate({ to: session.pages.length > 0 ? "/filter" : "/" })
	}
	useBack(close)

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
		<view className="screen">
			<view className="bar">
				<Tool icon="close" onClick={close} />
				<Tool
					icon={torch ? "flash" : "flashOff"}
					color={torch ? "#1fc7a8" : "#ffffff"}
					onClick={() => setTorch((on) => !on)}
				/>
			</view>

			<view className="viewfinder">
				<nyx-camera
					id="camera"
					className="fill"
					torch={torch}
					binddetect={(event) => setFound(event.detail.found)}
					binderror={(event) => setError(event.detail.message)}
				/>
				<view className="viewfinder-overlay">
					<text className="chip">
						{error || (found ? "Ready" : "Looking for a document…")}
					</text>
					{retaking ? null : (
						<RadioGroupRoot
							value={mode}
							onValueChange={(value) =>
								useScanSession.getState().setMode(value as CaptureMode)
							}
						>
							<view className="modes">
								{MODES.map(({ value, label }) => (
									<Radio
										key={value}
										value={value}
										className={mode === value ? "mode mode-on" : "mode"}
									>
										<text className="mode-text">{label}</text>
									</Radio>
								))}
							</view>
						</RadioGroupRoot>
					)}
				</view>
			</view>

			<view className="controls">
				<view className="control-side">
					<Tool icon="gallery" label="Import" onClick={importPhotos} />
				</view>
				<Button
					className={busy ? "shutter shutter-busy" : "shutter"}
					onClick={shoot}
					buttonProps={{
						"accessibility-element": true,
						"accessibility-label": "Take photo"
					}}
				>
					<view className="shutter-core" />
				</Button>
				<view className="control-side">
					{waiting > 0 ? (
						<Button
							className="done"
							onClick={() => navigate({ to: "/transform" })}
						>
							<text className="done-text">{`Done (${count})`}</text>
						</Button>
					) : null}
				</view>
			</view>
		</view>
	)
}
