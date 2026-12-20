import type { ReactNode } from "@lynx-js/react"
import { clsx } from "clsx"

import { usePresence } from "@/lib/hooks/use-presence"

/** Length of the exit animation; must match `.drawer-out`. */
export const SIDEBAR_EXIT_MS = 160

interface SidebarProps {
	open: boolean
	/** Called on a backdrop tap. */
	onClose: () => void
	children?: ReactNode
}

/**
 * Empty drawer on the start side (left, or right in right-to-left). It stays mounted through its exit animation and
 * stops taking touches as soon as it starts closing, like `Sheet`.
 */
export function Sidebar({ open, onClose, children }: SidebarProps) {
	if (!usePresence(open, SIDEBAR_EXIT_MS)) return null
	return (
		<view className="drawer-layer" user-interaction-enabled={open}>
			<view
				className={clsx("drawer-backdrop", open ? "fade-in" : "fade-out")}
				bindtap={() => onClose()}
			/>
			<view className={clsx("drawer", open ? "drawer-in" : "drawer-out")}>
				<view className="drawer__surface">{children}</view>
			</view>
		</view>
	)
}
