import { List, SwipeAction } from "@lynx-js/lynx-ui"
import { useEffect, useRef, useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"

import { Confirm } from "@/lib/components/confirm"
import { Icon } from "@/lib/components/icon"
import { Button } from "@/lib/components/ui/button"
import { Screen } from "@/lib/components/ui/screen"
import { Skeleton } from "@/lib/components/ui/skeleton"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"
import {
	type DocSummary,
	docs,
	fileUri,
	images,
	THUMBNAIL_SIDE
} from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"

/** The last list shown, so returning home does not start from a blank screen. */
let lastFiles: DocSummary[] | null = null

/** Drops a document deleted on another screen from the remembered list. */
export function forgetFile(id: string) {
	lastFiles = lastFiles?.filter((file) => file.id !== id) ?? null
}

export function HomeScreen() {
	const navigate = useNavigate()
	const [files, setFiles] = useState<DocSummary[] | null>(lastFiles)
	const [deleting, setDeleting] = useState<DocSummary | null>(null)
	/** Kept after `deleting` clears, so the closing sheet keeps its title. */
	const [deletingName, setDeletingName] = useState("")
	/** Documents whose missing thumbnail has already been requested. */
	const thumbRequested = useRef(new Set<string>())
	/**
	 * Native replies below can land after this screen unmounted (tapping a
	 * file while its list/thumbnails are still loading); patching state
	 * then would hit a destroyed list.
	 */
	const mounted = useRef(true)
	useEffect(() => {
		mounted.current = true
		return () => {
			mounted.current = false
		}
	}, [])

	useBack(() => {
		"background only"
		if (deleting) setDeleting(null)
		else docs.exit()
	})

	useEffect(() => {
		docs.list().then(
			(all) => {
				if (mounted.current) setFiles(all)
			},
			(error) => {
				console.error(error)
				if (mounted.current) setFiles([])
			}
		)
	}, [])

	useEffect(() => {
		lastFiles = files
	}, [files])

	// The list reply only carries thumbnails already on disk, so the first
	// paint never waits on image rendering. Missing ones render now on the
	// image worker and patch into the row when they land (which also warms
	// the cache for the next visit).
	useEffect(() => {
		if (!files) return
		for (const file of files) {
			if (file.thumbnail || !file.firstPage) continue
			if (thumbRequested.current.has(file.id)) continue
			thumbRequested.current.add(file.id)
			images.render(file.firstPage, THUMBNAIL_SIDE).then(
				(path) => {
					if (!path || !mounted.current) return
					setFiles(
						(all) =>
							all?.map((item) =>
								item.id === file.id && !item.thumbnail
									? { ...item, thumbnail: path }
									: item
							) ?? null
					)
				},
				() => thumbRequested.current.delete(file.id)
			)
		}
	}, [files])

	const scan = () => {
		"background only"
		useScanSession.getState().start()
		navigate({ to: "/capture" })
	}

	const open = (id: string) => {
		"background only"
		docs.get(id).then((doc) => {
			useScanSession.getState().open(doc)
			navigate({ to: "/export" })
		}, console.error)
	}

	// Optimistic: the sheet closes and the row leaves in the same frame as
	// the tap; the native delete (queue + file IO + reply round-trip) lands
	// behind that. Only a failure puts the row back, at its old index.
	const remove = () => {
		"background only"
		if (!deleting) return
		const file = deleting
		const at = files?.findIndex((item) => item.id === file.id) ?? -1
		setDeleting(null)
		setFiles((all) => all?.filter((item) => item.id !== file.id) ?? null)
		docs.remove(file.id).catch((error) => {
			console.error(error)
			setFiles((all) => (all ? restoreFile(all, file, at) : all))
		})
	}

	return (
		<Screen depth={0}>
			<view className="appbar appbar--large">
				<Text className="headline">Nyx Scanner</Text>
				<Text className="supporting">
					{files?.length
						? `${files.length} ${files.length === 1 ? "document" : "documents"}`
						: "Your documents"}
				</Text>
			</view>

			{files === null ? (
				<view className="fill fade-in-late">
					<Skeleton className="skeleton--row" />
					<Skeleton className="skeleton--row" />
					<Skeleton className="skeleton--row" />
				</view>
			) : files.length === 0 ? (
				<view className="fill center rise">
					<view className="empty-mark center">
						<Icon name="pdf" size={44} color="#4fdbc0" />
					</view>
					<Text className="title">No scans yet</Text>
					<Text className="dim">Tap Scan to add your first document</Text>
				</view>
			) : (
				<List
					className="fill fade-in"
					style={{ width: "100%" }}
					listId="files"
					listType="single"
					spanCount={1}
					scrollOrientation="vertical"
				>
					{files.map((file) => (
						<list-item key={file.id} item-key={file.id}>
							<SwipeAction
								className="swipe"
								swipeActionId={file.id}
								enableSwipe={true}
								displayArea={
									<view className="row-wrap" bindtap={() => open(file.id)}>
										<view className="row">
											<image
												className="row__thumb"
												mode="aspectFill"
												src={fileUri(file.thumbnail)}
											/>
											<view className="row__body">
												<Text className="row__title" maxLines={1}>
													{file.name}
												</Text>
												<Text className="supporting">{describe(file)}</Text>
											</view>
										</view>
									</view>
								}
								actionArea={
									<view
										className="swipe__delete center"
										bindtap={() => {
											setDeletingName(file.name)
											setDeleting(file)
										}}
									>
										<Icon name="trash" color="#690005" />
									</view>
								}
							/>
						</list-item>
					))}
				</List>
			)}

			<view className="fab pop">
				<Button className="btn--fab" label="Scan" onClick={scan}>
					<view className="btn__icon">
						<Icon name="camera" color="#00382e" />
					</view>
					<Text>Scan</Text>
				</Button>
			</view>

			<Confirm
				show={deleting !== null}
				title={`Delete "${deletingName}"?`}
				action="Delete"
				destructive
				onCancel={() => setDeleting(null)}
				onConfirm={remove}
			/>
		</Screen>
	)
}

/** Reinserts an optimistically removed document at its old index. */
export function restoreFile(
	all: DocSummary[],
	file: DocSummary,
	at: number
): DocSummary[] {
	if (all.some((item) => item.id === file.id)) return all
	const next = [...all]
	next.splice(Math.max(0, Math.min(at, next.length)), 0, file)
	return next
}

function describe(file: DocSummary) {
	const date = new Date(file.updatedAt).toLocaleDateString()
	return `${date} · ${file.pageCount} ${file.pageCount === 1 ? "page" : "pages"}`
}
