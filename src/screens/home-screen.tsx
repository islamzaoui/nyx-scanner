import { Button, List, SwipeAction } from "@lynx-js/lynx-ui"
import { useEffect, useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"

import { Confirm } from "../lib/components/confirm.js"
import { Icon } from "../lib/components/icon.js"
import { useBack } from "../lib/hooks/use-back.js"
import { type DocSummary, docs, fileUri } from "../lib/native/index.js"
import { useScanSession } from "../lib/store/scan-session.js"

export function HomeScreen() {
	const navigate = useNavigate()
	const [files, setFiles] = useState<DocSummary[] | null>(null)
	const [deleting, setDeleting] = useState<DocSummary | null>(null)

	useBack(docs.exit)

	useEffect(() => {
		docs.list().then(setFiles, (error) => {
			console.error(error)
			setFiles([])
		})
	}, [])

	const scan = () => {
		"background only"
		useScanSession.getState().start()
		navigate({ to: "/capture" })
	}

	const open = (id: string) => {
		"background only"
		docs.get(id).then((doc) => {
			useScanSession.getState().open(doc)
			navigate({ to: "/filter" })
		}, console.error)
	}

	const remove = () => {
		"background only"
		if (!deleting) return
		const { id } = deleting
		setDeleting(null)
		docs.remove(id).then(() => {
			setFiles((all) => all?.filter((file) => file.id !== id) ?? null)
		}, console.error)
	}

	return (
		<view className="screen">
			<view className="header">
				<text className="heading">Nyx Scanner</text>
			</view>

			{files?.length === 0 ? (
				<view className="empty">
					<Icon name="camera" size={56} color="#4b5563" />
					<text className="muted">No scans yet</text>
				</view>
			) : (
				<List
					className="files"
					listId="files"
					listType="single"
					spanCount={1}
					scrollOrientation="vertical"
				>
					{(files ?? []).map((file) => (
						<list-item key={file.id} item-key={file.id}>
							<SwipeAction
								className="file-swipe"
								swipeActionId={file.id}
								enableSwipe={true}
								displayArea={
									<view className="file" bindtap={() => open(file.id)}>
										<image
											className="file-thumbnail"
											mode="aspectFill"
											src={fileUri(file.thumbnail)}
										/>
										<view className="file-text">
											<text className="file-name" text-maxline="1">
												{file.name}
											</text>
											<text className="muted">{describe(file)}</text>
										</view>
									</view>
								}
								actionArea={
									<view
										className="file-delete"
										bindtap={() => setDeleting(file)}
									>
										<Icon name="trash" />
									</view>
								}
							/>
						</list-item>
					))}
				</List>
			)}

			<Button className="fab" onClick={scan}>
				<Icon name="camera" size={28} color="#04120f" />
				<text className="fab-text">Scan</text>
			</Button>

			<Confirm
				show={deleting !== null}
				title={`Delete "${deleting?.name ?? ""}"?`}
				action="Delete"
				onCancel={() => setDeleting(null)}
				onConfirm={remove}
			/>
		</view>
	)
}

function describe(file: DocSummary) {
	const date = new Date(file.updatedAt).toLocaleDateString()
	return `${date} · ${file.pageCount} ${file.pageCount === 1 ? "page" : "pages"}`
}
