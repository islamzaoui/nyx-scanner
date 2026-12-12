import { Button as Pressable, ScrollView } from "@lynx-js/lynx-ui"
import {
	memo,
	runOnBackground,
	runOnMainThread,
	useCallback,
	useEffect,
	useMainThreadRef,
	useMemo,
	useRef,
	useState
} from "@lynx-js/react"
import type { MainThread } from "@lynx-js/types"
import { useNavigate } from "@tanstack/react-router"
import { clsx } from "clsx"

import { Confirm } from "@/lib/components/confirm"
import { Icon } from "@/lib/components/icon"
import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { FadeImage } from "@/lib/components/ui/fade-image"
import { Input } from "@/lib/components/ui/input"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Spinner } from "@/lib/components/ui/spinner"
import { Text } from "@/lib/components/ui/text"
import { type Size, Turnable } from "@/lib/components/ui/turnable"
import { ZoomViewer } from "@/lib/components/zoom-viewer"
import { useBack } from "@/lib/hooks/use-back"
import { renderKey, useRenders } from "@/lib/hooks/use-renders"
import { docs, type FilterName, fileUri, images, type Page } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"
import { forgetFile } from "./home-screen"

export const FILTERS: { name: FilterName; label: string }[] = [
	{ name: "original", label: "Original" },
	{ name: "enhance", label: "Enhanced" },
	{ name: "magic", label: "Vivid" },
	{ name: "noshadow", label: "No Shadows" },
	{ name: "bw", label: "B&W" },
	{ name: "eco", label: "Ink Saver" },
	{ name: "gray", label: "Grayscale" }
]

type Prompt = "delete" | "discard" | "rename" | null

/**
 * One page of the pager. Memoized on the image path, rotation and loading flag so that
 * unrelated state changes (rename sheet, compare, pager index during a
 * swipe) never re-create image elements for pages that have not changed.
 */
const PageImage = memo(function PageImage({
	src,
	rotation,
	loading
}: {
	src?: string
	rotation: number
	loading: boolean
}) {
	const [size, setSize] = useState<Size>()
	return (
		<view className="page center">
			{src ? (
				<Turnable rotation={rotation} image={size}>
					<FadeImage src={fileUri(src)} onSize={setSize} />
				</Turnable>
			) : loading ? (
				<view className="center fade-in">
					<Spinner />
					<Text className="loading-note dim">Processing…</Text>
				</view>
			) : null}
		</view>
	)
})

interface FilterPagerProps {
	pages: Page[]
	index: number
	width: number
	/** A sheet is open: hold render patches until it closes. */
	deferring: boolean
	onIndexChange: (index: number) => void
	/** The page was tapped. */
	onZoom: () => void
}

/** Length of the compare layer's exit; must match `.fade-out`. */
const FADE_OUT_MS = 160

/** A touch shorter and stiller than this is a tap, not a swipe. */
const TAP_MS = 300
const TAP_PX = 8

/**
 * The stage and pager row, owning all render/preview state.
 *
 * Split out of the screen so that preview completions re-render only this
 * subtree instead of the whole screen (toolbar, filter row, sheets). Touch
 * delivery on the main thread stalls while the JS thread is mid-render, so
 * keeping those renders small and rare is what keeps swiping smooth.
 * Memoized against screen-level state (sheets, rename typing) that does
 * not affect the pager.
 */
const FilterPager = memo(function FilterPager({
	pages,
	index,
	width,
	deferring: sheetOpen,
	onIndexChange,
	onZoom
}: FilterPagerProps) {
	const page = pages[index]
	const [comparing, setComparing] = useState(false)
	// The compare layer outlives the hold by one fade.
	const [compareShown, setCompareShown] = useState(false)
	if (comparing && !compareShown) setCompareShown(true)
	useEffect(() => {
		if (comparing) return
		const timer = setTimeout(() => setCompareShown(false), FADE_OUT_MS)
		return () => clearTimeout(timer)
	}, [comparing])
	const [swiping, setSwiping] = useState(false)
	// Renders are requested for the last settled page only: requesting the
	// next neighbours mid-swipe kept native render/decode work (and the
	// layout passes their image arrivals trigger) inside the gesture.
	const [restIndex, setRestIndex] = useState(index)
	useEffect(() => {
		if (!swiping) setRestIndex(index)
	}, [index, swiping])
	// Previews are rendered unrotated and turned in the view: rotating is then
	// instant and animated, with no new render to swap in. Saving still bakes
	// the rotation into the file.
	const upright = useMemo(
		() => pages.map((item) => ({ ...item, rotation: 0 })),
		[pages]
	)
	const { renders, pending } = useRenders(upright, restIndex)
	// Render results are applied to the pager from a snapshot that only
	// syncs while the UI is at rest. A completion landing mid-swipe (or
	// mid-sheet) used to apply its patch on the main thread in the middle
	// of the gesture — visible as a hitch and blocked touch delivery.
	// Deferring batches all of them into one patch when the swipe ends.
	const [shownRenders, setShownRenders] = useState(renders)
	const deferring = swiping || comparing || sheetOpen
	useEffect(() => {
		if (!deferring) setShownRenders(renders)
	}, [renders, deferring])
	// Most recently rendered image per page (renderKeys are appended in
	// completion order, so the last entry for a page wins). Kept on screen
	// while a new filter renders instead of swapping out for a blank page.
	const fallbackByPage = useMemo(() => {
		const byPage = new Map<string, string>()
		for (const [key, path] of Object.entries(shownRenders)) {
			byPage.set(key.slice(0, key.indexOf(":")), path)
		}
		return byPage
	}, [shownRenders])
	const [unfiltered, setUnfiltered] = useState<Record<string, string>>({})

	const shown = upright[index]
	const base = shown ? { ...shown, filter: "original" as const } : undefined
	const baseKey = base ? renderKey(base) : ""
	// While Compare is held, the flattened original (or the raw photo until
	// that render lands) covers the filtered page.
	const compareSrc = page ? fileUri(unfiltered[baseKey] ?? page.original) : ""
	const currentKey = shown ? renderKey(shown) : ""
	const [compareSize, setCompareSize] = useState<Size>()
	const loading = !!page && pending.has(currentKey) && !renders[currentKey]

	// Render the image "Compare" shows, but only for the settled page:
	// starting it at the mid-swipe index crossing kept a render in flight
	// for the whole gesture.
	const restPage = upright[restIndex]
	const restBase = restPage
		? { ...restPage, filter: "original" as const }
		: undefined
	const restBaseKey = restBase ? renderKey(restBase) : ""
	useEffect(() => {
		if (!restBase) return
		// The reply can land after this pager unmounted (navigating away
		// right after arriving here); patching state then is unsafe.
		let cancelled = false
		images.render(restBase).then((path) => {
			if (path && !cancelled)
				setUnfiltered((all) => ({ ...all, [restBaseKey]: path }))
		}, console.error)
		return () => {
			cancelled = true
		}
	}, [restBaseKey])

	// Filters are rendered on demand (with the spinner) instead of
	// prerendering all of them per page: that background work competed with
	// image decoding and paging for CPU and made swipes hitch.

	const startComparing = useCallback(() => {
		"background only"
		setComparing(true)
	}, [])
	const stopComparing = useCallback(() => {
		"background only"
		setComparing(false)
	}, [])
	// A page change mid-hold (swipe with a second finger) must not stick.
	useEffect(() => {
		setComparing(false)
	}, [index, page?.id])

	// Custom pager (not lynx-ui Swiper): Swiper's layered main-thread touch
	// handlers execute a long interpreted-JS chain on every swipe end, which
	// slowed to ~70ms and blocked touch delivery while preview renders were
	// in flight. These handlers do the minimum on the main thread — track
	// the touch, move the track by transform, settle — and cross to the JS
	// thread once at settle.
	const trackRef = useMainThreadRef<MainThread.Element>(null)
	const drag = useMainThreadRef({
		id: -1,
		startX: 0,
		startY: 0,
		startT: 0,
		atRest: true,
		startOffset: -index * width,
		offset: -index * width,
		lastX: 0,
		lastT: 0,
		velocity: 0,
		raf: 0
	})

	const notifyStart = useCallback(() => {
		"background only"
		setSwiping(true)
	}, [])
	const notifySettled = useCallback(
		(to: number) => {
			"background only"
			setSwiping(false)
			onIndexChange(to)
		},
		[onIndexChange]
	)

	function setOffsetMT(offset: number) {
		"main thread"
		drag.current.offset = offset
		trackRef.current?.setStyleProperties({
			transform: `translateX(${offset}px)`
		})
	}

	function animateToMT(toPage: number) {
		"main thread"
		const from = drag.current.offset
		const target = -toPage * width
		let startTs = 0
		cancelAnimationFrame(drag.current.raf)
		const step = (ts: number) => {
			if (!startTs) startTs = Number(ts)
			const p = Math.min((ts - startTs) / 220, 1)
			const eased = 1 - (1 - p) ** 3
			setOffsetMT(from + (target - from) * eased)
			if (p < 1) drag.current.raf = requestAnimationFrame(step)
			else runOnBackground(notifySettled)(toPage)
		}
		drag.current.raf = requestAnimationFrame(step)
	}

	function cancelAnimMT() {
		"main thread"
		cancelAnimationFrame(drag.current.raf)
	}

	// A settle animation outliving the pager (navigating away mid-swipe)
	// would keep patching the destroyed track's transform and settle into
	// an unmounted screen; stop it on the way out.
	useEffect(
		() => () => {
			runOnMainThread(cancelAnimMT)()
		},
		[]
	)

	function touchStartMT(event: MainThread.TouchEvent) {
		"main thread"
		const touch = event.touches[0]
		if (!touch) return
		cancelAnimationFrame(drag.current.raf)
		drag.current.id = touch.identifier
		drag.current.startX = touch.pageX
		drag.current.startY = touch.pageY
		drag.current.startT = event.timestamp
		// Catching a settling page is not a tap on it.
		drag.current.atRest = drag.current.offset % width === 0
		drag.current.startOffset = drag.current.offset
		drag.current.lastX = touch.pageX
		drag.current.lastT = event.timestamp
		drag.current.velocity = 0
		runOnBackground(notifyStart)()
	}

	function touchMoveMT(event: MainThread.TouchEvent) {
		"main thread"
		const touch =
			event.touches.find((t) => t.identifier === drag.current.id) ??
			event.changedTouches[0]
		if (!touch) return
		const dt = event.timestamp - drag.current.lastT
		if (dt > 0) {
			drag.current.velocity = (touch.pageX - drag.current.lastX) / dt
		}
		drag.current.lastX = touch.pageX
		drag.current.lastT = event.timestamp
		const raw = drag.current.startOffset + (touch.pageX - drag.current.startX)
		const min = -(pages.length - 1) * width
		const clamped =
			raw > 0 ? raw * 0.35 : raw < min ? min + (raw - min) * 0.35 : raw
		setOffsetMT(clamped)
	}

	function touchEndMT(event: MainThread.TouchEvent) {
		"main thread"
		drag.current.id = -1
		const current = Math.round(-drag.current.startOffset / width)
		const dx = drag.current.lastX - drag.current.startX
		let to = current
		if (dx < -width * 0.35 || (dx < 0 && drag.current.velocity < -0.5)) {
			to = current + 1
		} else if (dx > width * 0.35 || (dx > 0 && drag.current.velocity > 0.5)) {
			to = current - 1
		}
		animateToMT(Math.max(0, Math.min(to, pages.length - 1)))
		const touch = event.changedTouches[0]
		if (
			touch &&
			drag.current.atRest &&
			event.timestamp - drag.current.startT < TAP_MS &&
			Math.abs(touch.pageX - drag.current.startX) < TAP_PX &&
			Math.abs(touch.pageY - drag.current.startY) < TAP_PX
		) {
			runOnBackground(onZoom)()
		}
	}

	function touchCancelMT() {
		"main thread"
		drag.current.id = -1
		animateToMT(Math.round(-drag.current.startOffset / width))
	}

	const go = useCallback(
		(to: number) => {
			"background only"
			if (to < 0 || to >= pages.length) return
			setSwiping(true)
			runOnMainThread(animateToMT)(to)
		},
		// animateToMT identity is per-render by design (fresh captures);
		// runOnMainThread snapshots it at call time.
		[pages.length]
	)

	// Pending is read through a ref so request/settle churn does not change
	// the page elements (and re-render every page) on its own; the current
	// page's spinner comes from `loading` state above regardless.
	const pendingRef = useRef(pending)
	useEffect(() => {
		pendingRef.current = pending
	}, [pending])

	// The track's initial transform is only read when the pager mounts
	// (page count frozen by the key below), so freeze it between mounts:
	// feeding it the live index would fight the main-thread drag offset on
	// every index change.
	const startIndex = useRef({ count: pages.length, index })
	if (startIndex.current.count !== pages.length) {
		startIndex.current = { count: pages.length, index }
	}

	return (
		<>
			<view className="stage">
				<view
					key={pages.length}
					className="pager-clip"
					main-thread:bindtouchstart={touchStartMT}
					main-thread:bindtouchmove={touchMoveMT}
					main-thread:bindtouchend={touchEndMT}
					main-thread:bindtouchcancel={touchCancelMT}
				>
					<view
						className="pager-track"
						main-thread:ref={trackRef}
						style={{
							width: `${pages.length * width}px`,
							transform: `translateX(${-startIndex.current.index * width}px)`
						}}
					>
						{upright.map((item, at) => {
							const key = renderKey(item)
							return (
								<view
									key={item.id}
									style={{ width: `${width}px`, height: "100%" }}
								>
									<PageImage
										src={shownRenders[key] ?? fallbackByPage.get(item.id)}
										rotation={pages[at]?.rotation ?? 0}
										loading={pendingRef.current.has(key)}
									/>
								</view>
							)
						})}
					</view>
				</view>
				{compareShown && page ? (
					<view
						className={clsx(
							"overlay compare-layer",
							comparing ? "fade-in" : "fade-out"
						)}
						key={page.id}
					>
						<Turnable rotation={page.rotation} image={compareSize}>
							<image
								className="full"
								mode="aspectFit"
								src={compareSrc}
								bindload={(event) =>
									setCompareSize({
										width: event.detail.width,
										height: event.detail.height
									})
								}
							/>
						</Turnable>
					</view>
				) : null}
				{loading && !comparing && !swiping ? (
					<view className="overlay center scrim fade-in-late">
						<Spinner />
						<Text className="loading-note">Processing…</Text>
					</view>
				) : null}
			</view>

			<view className="stage-bar">
				<view className="stepper">
					{pages.length > 1 ? (
						<>
							<Tool
								icon="left"
								disabled={index <= 0}
								onClick={() => go(index - 1)}
							/>
							<Text>{`${index + 1} / ${pages.length}`}</Text>
							<Tool
								icon="right"
								disabled={index >= pages.length - 1}
								onClick={() => go(index + 1)}
							/>
						</>
					) : (
						<Text className="dim">1 page</Text>
					)}
				</view>
				<view
					className={clsx("chip", comparing && "chip--on")}
					bindtouchstart={startComparing}
					bindtouchend={stopComparing}
					bindtouchcancel={stopComparing}
				>
					<view className="btn__icon">
						<Icon
							name="compare"
							size={16}
							color={comparing ? "#00382e" : "#e2e4e3"}
						/>
					</view>
					<Text>Hold to compare</Text>
				</view>
			</view>
		</>
	)
})

export function FilterScreen() {
	const navigate = useNavigate()
	const pages = useScanSession((state) => state.pages)
	const index = useScanSession((state) => state.index)
	const name = useScanSession((state) => state.name)
	const dirty = useScanSession((state) => state.dirty)
	const page = pages[index]
	const [prompt, setPrompt] = useState<Prompt>(null)
	// Rename text lives in a ref: typing must not re-render this screen (and
	// with it the pager) on every keystroke.
	const draft = useRef(name)
	const [saving, setSaving] = useState(false)
	const [zoomed, setZoomed] = useState(false)
	const width = SystemInfo.pixelWidth / SystemInfo.pixelRatio

	const back = () => {
		"background only"
		if (dirty) setPrompt("discard")
		else navigate({ to: "/" })
	}
	const zoom = useCallback(() => {
		"background only"
		setZoomed(true)
	}, [])
	useBack(() => {
		"background only"
		if (zoomed) setZoomed(false)
		else if (prompt) setPrompt(null)
		else back()
	})

	const capture = (replacing: number | null) => {
		"background only"
		useScanSession.getState().retake(replacing)
		navigate({ to: "/capture" })
	}

	const rotate = () => {
		"background only"
		if (!page) return
		useScanSession
			.getState()
			.updatePage(index, { rotation: (page.rotation + 270) % 360 })
	}

	const cancelPrompt = useCallback(() => {
		"background only"
		setPrompt(null)
	}, [])

	const askDelete = useCallback(() => {
		"background only"
		setPrompt("delete")
	}, [])

	const remove = useCallback(() => {
		"background only"
		setPrompt(null)
		const { docId, removePage } = useScanSession.getState()
		if (pages.length > 1) {
			removePage(index)
			return
		}
		// The last page takes the whole document with it. A scan that was never
		// saved has nothing on disk to delete.
		if (!docId) {
			navigate({ to: "/" })
			return
		}
		docs.remove(docId).then(() => {
			forgetFile(docId)
			navigate({ to: "/" })
		}, console.error)
	}, [index, pages.length, navigate])

	const rename = useCallback(() => {
		"background only"
		setPrompt(null)
		const value = draft.current.trim()
		const session = useScanSession.getState()
		if (value && value !== session.name) session.setName(value)
	}, [])

	const discard = useCallback(() => {
		"background only"
		navigate({ to: "/" })
	}, [navigate])

	const onIndexChange = useCallback((current: number) => {
		"background only"
		useScanSession.getState().setIndex(current)
	}, [])

	const selectFilter = useCallback(
		(filter: FilterName) => {
			"background only"
			useScanSession.getState().updatePage(index, { filter })
		},
		[index]
	)

	const confirm = () => {
		"background only"
		if (saving) return
		setSaving(true)
		const { docId, createdAt, saved } = useScanSession.getState()
		docs.save({ ...(docId ? { id: docId } : {}), name, createdAt, pages }).then(
			(doc) => {
				saved(doc)
				navigate({ to: "/export" })
			},
			(error) => {
				console.error(error)
				setSaving(false)
			}
		)
	}

	return (
		<Screen depth={3}>
			<Bar>
				<Tool icon="back" onClick={back} />
				<view
					className="appbar__title"
					bindtap={() => {
						draft.current = name
						setPrompt("rename")
					}}
				>
					<Text maxLines={1}>{name}</Text>
					<view className="appbar__edit">
						<Icon name="edit" size={16} color="#9aa5a3" />
					</view>
				</view>
				<Button
					className="btn--small"
					disabled={saving}
					label="Save"
					onClick={confirm}
				>
					{saving ? <Spinner size="small" /> : <Text>Save</Text>}
				</Button>
			</Bar>

			<FilterPager
				pages={pages}
				index={index}
				width={width}
				deferring={prompt !== null || zoomed}
				onIndexChange={onIndexChange}
				onZoom={zoom}
			/>

			<ScrollView
				className="filters"
				scrollOrientation="horizontal"
				scrollviewId="filters"
			>
				{FILTERS.map((filter) => {
					const on = page?.filter === filter.name
					return (
						<Pressable
							key={filter.name}
							className="filter"
							onClick={() => selectFilter(filter.name)}
						>
							<view
								className={clsx("filter__frame", on && "filter__frame--on")}
							>
								<view className={`filter__paper paper-${filter.name}`}>
									<view className="filter__ink" />
									<view className="filter__ink" />
									<view className="filter__ink filter__ink--short" />
								</view>
							</view>
							<Text
								className={clsx("filter__label", on && "filter__label--on")}
							>
								{filter.label}
							</Text>
						</Pressable>
					)
				})}
			</ScrollView>

			<view className="toolbar">
				<view className="toolbar__item">
					<Tool icon="add" label="Add" onClick={() => capture(null)} />
				</view>
				<view className="toolbar__item">
					<Tool icon="camera" label="Retake" onClick={() => capture(index)} />
				</view>
				<view className="toolbar__item">
					<Tool icon="rotate" label="Rotate" onClick={rotate} />
				</view>
				<view className="toolbar__item">
					<Tool
						icon="crop"
						label="Crop"
						onClick={() => navigate({ to: "/crop" })}
					/>
				</view>
				<view className="toolbar__item">
					<Tool
						icon="reorder"
						label="Reorder"
						disabled={pages.length < 2}
						onClick={() => navigate({ to: "/reorder" })}
					/>
				</view>
				<view className="toolbar__item">
					<Tool
						icon="trash"
						label="Delete"
						name="Delete page"
						onClick={askDelete}
					/>
				</view>
			</view>

			<Confirm
				show={prompt === "delete"}
				title={
					pages.length > 1
						? "Delete this page?"
						: "Delete the last page and this scan?"
				}
				action="Delete"
				destructive
				onCancel={cancelPrompt}
				onConfirm={remove}
			/>
			<Confirm
				show={prompt === "discard"}
				title="Discard unsaved changes?"
				action="Discard"
				destructive
				onCancel={cancelPrompt}
				onConfirm={discard}
			/>
			<Confirm
				show={prompt === "rename"}
				title="Rename"
				action="Save"
				onCancel={cancelPrompt}
				onConfirm={rename}
			>
				<Input
					defaultValue={name}
					onInput={(value) => {
						draft.current = value
					}}
					onSubmit={rename}
				/>
			</Confirm>
			{zoomed && page ? (
				<ZoomViewer page={page} onClose={() => setZoomed(false)} />
			) : null}
		</Screen>
	)
}
