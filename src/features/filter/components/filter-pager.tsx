import {
	memo,
	runOnBackground,
	runOnMainThread,
	useCallback,
	useEffect,
	useMainThreadRef,
	useMemo,
	useRef
} from "@lynx-js/react"
import type { MainThread } from "@lynx-js/types"

import { Tool } from "@/lib/components/tool"
import { Spinner } from "@/lib/components/ui/spinner"
import { Text } from "@/lib/components/ui/text"
import { useHeld } from "@/lib/hooks/use-held"
import { renderKey, useRenders } from "@/lib/hooks/use-renders"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { useCovered, useFilterStore } from "../store"
import { CompareChip } from "./compare-chip"
import { CompareLayer } from "./compare-layer"
import { PageImage } from "./page-image"

/** A touch shorter and stiller than this is a tap, not a swipe. */
const TAP_MS = 300
const TAP_PX = 8

const SETTLE_MS = 220

/**
 * The stage and pager row, owning all render/preview state.
 *
 * Kept apart from the rest of the screen so that preview completions
 * re-render only this subtree instead of the whole screen (toolbar, filter
 * row, sheets). Touch delivery on the main thread stalls while the JS thread
 * is mid-render, so keeping those renders small and rare is what keeps
 * swiping smooth.
 */
export const FilterPager = memo(function FilterPager() {
	const t = useT()
	const pages = useScanSession((state) => state.pages)
	const index = useScanSession((state) => state.index)
	const comparing = useFilterStore((state) => state.comparing)
	const swiping = useFilterStore((state) => state.swiping)
	const covered = useCovered()
	const zoom = useFilterStore((state) => state.zoom)
	const startSwipe = useFilterStore((state) => state.startSwipe)
	const settle = useFilterStore((state) => state.settle)
	const stopCompare = useFilterStore((state) => state.stopCompare)
	const prepareCompare = useFilterStore((state) => state.prepareCompare)
	const width = SystemInfo.pixelWidth / SystemInfo.pixelRatio
	const page = pages[index]

	// Renders are requested for the last settled page only: requesting the
	// next neighbours mid-swipe kept native render/decode work (and the
	// layout passes their image arrivals trigger) inside the gesture.
	const restIndex = useHeld(index, swiping)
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
	// Holding batches all of them into one patch when the swipe ends.
	const shownRenders = useHeld(renders, swiping || comparing || covered)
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

	const shown = upright[index]
	const currentKey = shown ? renderKey(shown) : ""
	const loading = !!page && pending.has(currentKey) && !renders[currentKey]

	// Render the image Compare shows, but only for the settled page: starting
	// it at the mid-swipe index crossing kept a render in flight for the whole
	// gesture. Filters themselves render on demand (with the spinner):
	// prerendering all of them per page competed with decoding and paging for
	// CPU and made swipes hitch.
	const restPage = upright[restIndex]
	const restBaseKey = restPage
		? renderKey({ ...restPage, filter: "original" })
		: ""
	useEffect(() => {
		if (restPage) prepareCompare(restPage)
	}, [restBaseKey])

	// A page change mid-hold (swipe with a second finger) must not stick.
	useEffect(() => {
		stopCompare()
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
			const p = Math.min((ts - startTs) / SETTLE_MS, 1)
			const eased = 1 - (1 - p) ** 3
			setOffsetMT(from + (target - from) * eased)
			if (p < 1) drag.current.raf = requestAnimationFrame(step)
			else runOnBackground(settle)(toPage)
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
		runOnBackground(startSwipe)()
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
			runOnBackground(zoom)()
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
			startSwipe()
			runOnMainThread(animateToMT)(to)
		},
		// animateToMT identity is per-render by design (fresh captures);
		// runOnMainThread snapshots it at call time.
		[pages.length]
	)

	// Pending is read through a ref so request/settle churn does not change
	// the page elements (and re-render every page) on its own; the current
	// page's spinner comes from `loading` above regardless.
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
				<CompareLayer />
				{loading && !comparing && !swiping ? (
					<view className="overlay center scrim fade-in-late">
						<Spinner />
						<Text className="loading-note">{t("common.processing")}</Text>
					</view>
				) : null}
			</view>

			<view className="stage-bar">
				<view className="stepper">
					{pages.length > 1 ? (
						<>
							<Tool
								icon="left"
								name={t("filter.previous")}
								disabled={index <= 0}
								onClick={() => go(index - 1)}
							/>
							<Text>{`${index + 1} / ${pages.length}`}</Text>
							<Tool
								icon="right"
								name={t("filter.next")}
								disabled={index >= pages.length - 1}
								onClick={() => go(index + 1)}
							/>
						</>
					) : (
						<Text className="dim">{t("common.pages", { count: 1 })}</Text>
					)}
				</view>
				<CompareChip />
			</view>
		</>
	)
})
