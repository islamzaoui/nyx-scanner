import { Button, ScrollView } from "@lynx-js/lynx-ui"
import { useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"

import { Icon, type IconName } from "../lib/components/icon.js"
import { Tool } from "../lib/components/tool.js"
import { useBack } from "../lib/hooks/use-back.js"
import { renderKey, useRenders } from "../lib/hooks/use-renders.js"
import { type ExportKind, exportPages, fileUri } from "../lib/native/index.js"
import { useScanSession } from "../lib/store/scan-session.js"

const ACTIONS: {
	kind: ExportKind
	label: string
	icon: IconName
	done: (folder: string) => string
}[] = [
	{
		kind: "toGallery",
		label: "Save to gallery",
		icon: "gallery",
		done: (folder) => `Saved to ${folder}`
	},
	{
		kind: "toPdf",
		label: "Save as PDF",
		icon: "pdf",
		done: (folder) => `PDF saved to ${folder}`
	},
	{ kind: "share", label: "Share PDF", icon: "share", done: () => "" }
]

export function ExportScreen() {
	const navigate = useNavigate()
	const { name, pages } = useScanSession()
	const renders = useRenders(pages)
	const [busy, setBusy] = useState(false)
	const [status, setStatus] = useState("")

	const back = () => {
		"background only"
		navigate({ to: "/filter" })
	}
	useBack(back)

	const run = (action: (typeof ACTIONS)[number]) => {
		"background only"
		if (busy) return
		setBusy(true)
		setStatus("Exporting…")
		exportPages(action.kind, name, pages).then(
			(folder) => {
				setStatus(action.done(folder ?? ""))
				setBusy(false)
			},
			(error: Error) => {
				setStatus(`Export failed: ${error.message}`)
				setBusy(false)
			}
		)
	}

	return (
		<view className="screen">
			<view className="bar">
				<Tool icon="back" onClick={back} />
				<text className="bar-title" text-maxline="1">
					{name}
				</text>
				<Button className="text-button" onClick={() => navigate({ to: "/" })}>
					<text className="text-button-label">Done</text>
				</Button>
			</view>

			<ScrollView
				className="previews"
				scrollOrientation="horizontal"
				scrollviewId="previews"
			>
				{pages.map((page) => (
					<view
						key={page.id}
						className={pages.length > 1 ? "preview" : "preview preview-only"}
					>
						<image
							className="fill"
							mode="aspectFit"
							src={fileUri(renders[renderKey(page)] ?? "")}
						/>
					</view>
				))}
			</ScrollView>

			<view className="status">
				<text className="muted">{status}</text>
			</view>

			<view className="actions">
				{ACTIONS.map((action) => (
					<Button
						key={action.kind}
						className={busy ? "action action-busy" : "action"}
						onClick={() => run(action)}
					>
						<Icon name={action.icon} />
						<text className="action-label">{action.label}</text>
					</Button>
				))}
			</view>
		</view>
	)
}
