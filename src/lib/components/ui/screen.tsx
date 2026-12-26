import { type ReactNode, useEffect, useState } from "@lynx-js/react"
import { clsx } from "clsx"

import { useLocale } from "@/lib/i18n"

/** Depth of the screen shown last, which decides the slide direction. */
let lastDepth = 0

/** A full-screen page that slides in from the side it was navigated from. */
export function Screen({
	depth,
	children
}: {
	depth: number
	children?: ReactNode
}) {
	const [animation] = useState(() => {
		if (depth === lastDepth) return "fade-in"
		// Fixed at mount: swapping the animation when the language changes
		// direction would replay it.
		const rtl = useLocale.getState().dir === "rtl"
		return depth > lastDepth !== rtl ? "from-right" : "from-left"
	})
	useEffect(() => {
		lastDepth = depth
	}, [depth])

	return <view className={clsx("screen", animation)}>{children}</view>
}

/** The top app bar: a leading action, a title and trailing actions. */
export function Bar({
	children,
	className
}: {
	children?: ReactNode
	className?: string
}) {
	return <view className={clsx("appbar", className)}>{children}</view>
}
