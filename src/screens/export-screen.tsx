import { ScrollView } from "@lynx-js/lynx-ui"
import { useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"
import { clsx } from "clsx"

import { Icon, type IconName } from "@/lib/components/icon"
import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { FadeImage } from "@/lib/components/ui/fade-image"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Sheet, SheetItem } from "@/lib/components/ui/sheet"
import { Skeleton } from "@/lib/components/ui/skeleton"
import { Text } from "@/lib/components/ui/text"
import { ZoomViewer } from "@/lib/components/zoom-viewer"
import { useBack } from "@/lib/hooks/use-back"
import { renderKey, useRenders } from "@/lib/hooks/use-renders"
import { type ExportKind, exportPages, fileUri, type Page } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"

interface Action {
	kind: ExportKind
	label: string
	hint: string
	icon: IconName
	done: (folder: string) => string
}

const SHARE: Action = {
	kind: "share",
	label: "Share as PDF",
	hint: "Send to another app",
	icon: "share",
	done: () => ""
}

const SAVE_ACTIONS: Action[] = [
	{
		kind: "toPdf",
		label: "Export as PDF",
		hint: "One file with every page",
		icon: "pdf",
		done: (folder) => `PDF saved to ${folder}`
	},
	{
		kind: "toGallery",
		label: "Export as Image",
		hint: "One picture per page",
		icon: "gallery",
		done: (folder) => `Saved to ${folder}`
	}
]

export function ExportScreen() {
	const navigate = useNavigate()
	const name = useScanSession((state) => state.name)
	const pages = useScanSession((state) => state.pages)
	const { renders } = useRenders(pages)
	const [busy, setBusy] = useState<ExportKind | null>(null)
	const [status, setStatus] = useState("")
	const [saveOpen, setSaveOpen] = useState(false)
	const [zoomed, setZoomed] = useState<Page | null>(null)

	const back = () => {
		"background only"
		navigate({ to: "/" })
	}
	useBack(() => {
		"background only"
		if (zoomed) setZoomed(null)
		else if (saveOpen) setSaveOpen(false)
		else back()
	})

	const edit = () => {
		"background only"
		navigate({ to: "/filter" })
	}

	const run = (action: Action) => {
		"background only"
		setSaveOpen(false)
		if (busy) return
		setBusy(action.kind)
		setStatus("Exporting…")
		exportPages(action.kind, name, pages).then(
			(folder) => {
				setStatus(action.done(folder ?? ""))
				setBusy(null)
			},
			(error: Error) => {
				setStatus(`Export failed: ${error.message}`)
				setBusy(null)
			}
		)
	}

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" onClick={back} />
				<view className="appbar__title">
					<Text maxLines={1}>{name}</Text>
				</view>
				<Tool icon="edit" name="Edit" onClick={edit} />
			</Bar>

			<ScrollView
				className="fill"
				style={{ width: "100%" }}
				scrollOrientation="horizontal"
				scrollviewId="previews"
			>
				{pages.map((page) => {
					const shown = renders[renderKey(page)]
					return (
						<view
							key={page.id}
							className={clsx("preview", pages.length > 1 && "preview--peek")}
							bindtap={() => setZoomed(page)}
						>
							{shown ? (
								<FadeImage src={fileUri(shown)} />
							) : (
								<Skeleton className="full" />
							)}
						</view>
					)
				})}
			</ScrollView>

			<view className="snackbar-slot">
				{status ? (
					<view key={status} className="snackbar rise">
						<Text>{status}</Text>
					</view>
				) : null}
			</view>

			<view className="actions">
				<Button
					variant="tonal"
					className="btn--grow"
					label="Save to device"
					disabled={busy !== null}
					onClick={() => setSaveOpen(true)}
				>
					<view className="btn__icon">
						<Icon name="download" size={20} />
					</view>
					<Text>Save</Text>
				</Button>
				<view className="actions__gap" />
				<Button
					className="btn--grow"
					label={SHARE.label}
					disabled={busy !== null}
					onClick={() => run(SHARE)}
				>
					<view className="btn__icon">
						<Icon name="share" size={20} color="#00382e" />
					</view>
					<Text>Share PDF</Text>
				</Button>
			</view>

			<Sheet
				open={saveOpen}
				title="Save to device"
				onClose={() => setSaveOpen(false)}
			>
				{SAVE_ACTIONS.map((action) => (
					<SheetItem
						key={action.kind}
						icon={action.icon}
						label={action.label}
						hint={action.hint}
						onClick={() => run(action)}
					/>
				))}
			</Sheet>
			{zoomed ? (
				<ZoomViewer page={zoomed} onClose={() => setZoomed(null)} />
			) : null}
		</Screen>
	)
}
