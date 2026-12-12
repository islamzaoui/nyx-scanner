import { Button as Pressable } from "@lynx-js/lynx-ui"
import {
	type ReactNode,
	runOnBackground,
	useEffect,
	useMainThreadRef,
	useState
} from "@lynx-js/react"
import type { MainThread } from "@lynx-js/types"
import { clsx } from "clsx"

import { Icon, type IconName } from "@/lib/components/icon"
import { Text } from "./text"

/** Length of the exit animation; must match `.sheet-out`. */
export const SHEET_EXIT_MS = 160

/** How far the handle has to be pulled down to dismiss. */
const DISMISS_PX = 80

interface SheetProps {
	open: boolean
	title: string
	/** Called on a backdrop tap or a swipe down. */
	onClose: () => void
	children?: ReactNode
}

/**
 * Modal bottom sheet. It stays in the page tree (not a native overlay) so the
 * window's keyboard inset lifts it above the keyboard, and it stops taking
 * touches as soon as it starts closing.
 */
export function Sheet({ open, title, onClose, children }: SheetProps) {
	const [mounted, setMounted] = useState(open)
	if (open && !mounted) setMounted(true)

	useEffect(() => {
		if (open) return
		const timer = setTimeout(() => setMounted(false), SHEET_EXIT_MS)
		return () => clearTimeout(timer)
	}, [open])

	const surface = useMainThreadRef<MainThread.Element>(null)
	const drag = useMainThreadRef({ start: 0, by: 0 })

	function dismiss() {
		"background only"
		onClose()
	}

	function touchStart(event: MainThread.TouchEvent) {
		"main thread"
		drag.current = { start: event.touches[0]?.pageY ?? 0, by: 0 }
		surface.current?.setStyleProperties({ transition: "none" })
	}

	function touchMove(event: MainThread.TouchEvent) {
		"main thread"
		const y = event.touches[0]?.pageY
		if (y === undefined) return
		drag.current.by = Math.max(0, y - drag.current.start)
		surface.current?.setStyleProperties({
			transform: `translateY(${drag.current.by}px)`
		})
	}

	function touchEnd() {
		"main thread"
		if (drag.current.by > DISMISS_PX) {
			runOnBackground(dismiss)()
			return
		}
		surface.current?.setStyleProperties({
			transition: "transform 180ms ease-out",
			transform: "translateY(0px)"
		})
	}

	if (!open && !mounted) return null
	return (
		<view className="sheet-layer" user-interaction-enabled={open}>
			<view
				className={clsx("sheet-backdrop", open ? "fade-in" : "fade-out")}
				bindtap={() => onClose()}
			/>
			{/* The outer view animates; the inner one follows the finger. */}
			<view className={clsx("sheet", open ? "sheet-in" : "sheet-out")}>
				<view className="sheet__surface" main-thread:ref={surface}>
					<view
						className="sheet__grip"
						main-thread:bindtouchstart={touchStart}
						main-thread:bindtouchmove={touchMove}
						main-thread:bindtouchend={touchEnd}
						main-thread:bindtouchcancel={touchEnd}
					>
						<view className="sheet__handle" />
						<Text className="sheet__title" maxLines={2}>
							{title}
						</Text>
					</view>
					{children}
				</view>
			</view>
		</view>
	)
}

/** One choice in an action sheet. */
export function SheetItem({
	icon,
	label,
	hint,
	onClick
}: {
	icon: IconName
	label: string
	hint: string
	onClick: () => void
}) {
	return (
		<Pressable
			className="sheet-item"
			onClick={onClick}
			buttonProps={{
				"accessibility-element": true,
				"accessibility-label": label
			}}
		>
			<Icon name={icon} />
			<view className="sheet-item__body">
				<Text className="sheet-item__label">{label}</Text>
				<Text className="dim">{hint}</Text>
			</view>
		</Pressable>
	)
}
