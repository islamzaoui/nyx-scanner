import { useEffect } from "@lynx-js/react"

/**
 * Runs `reset` when the screen unmounts, so a screen store starts clean on
 * the next visit instead of flashing what was left open last time.
 */
export function useResetOnLeave(reset: () => void) {
	useEffect(() => reset, [reset])
}
