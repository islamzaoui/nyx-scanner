import { useEffect, useState } from "@lynx-js/react"

/**
 * Whether something that is `open` should be in the tree: it stays for
 * `exitMs` after closing, so its exit animation can play.
 */
export function usePresence(open: boolean, exitMs: number): boolean {
	const [mounted, setMounted] = useState(open)
	if (open && !mounted) setMounted(true)

	useEffect(() => {
		if (open) return
		const timer = setTimeout(() => setMounted(false), exitMs)
		return () => clearTimeout(timer)
	}, [open, exitMs])

	return open || mounted
}
