import { type ReactNode, useState } from "@lynx-js/react"
import { clsx } from "clsx"

import { usePresence } from "@/lib/hooks/use-presence"
import { useLocale } from "@/lib/i18n"

/** Length of the exit animation; must match `.drawer-out-*`. */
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
export function Sidebar(props: SidebarProps) {
	return usePresence(props.open, SIDEBAR_EXIT_MS) ? <Drawer {...props} /> : null
}

function Drawer({ open, onClose, children }: SidebarProps) {
	const dir = useLocale((state) => state.dir)
	// The side it slid in from, kept while it is open: swapping the animation
	// when the language changes direction would replay it.
	const [enteredDir] = useState(dir)
	return (
		<view className="drawer-layer" user-interaction-enabled={open}>
			<view
				className={clsx("drawer-backdrop", open ? "fade-in" : "fade-out")}
				bindtap={() => onClose()}
			/>
			<view
				className={clsx(
					"drawer",
					open ? `drawer-in-${enteredDir}` : `drawer-out-${dir}`
				)}
			>
				<view className="drawer__surface">{children}</view>
			</view>
		</view>
	)
}
