import { useEffect, useState } from "@lynx-js/react"

/** `value`, kept at what it last was while `hold` is true. */
export function useHeld<T>(value: T, hold: boolean): T {
	const [held, setHeld] = useState(value)
	useEffect(() => {
		if (!hold) setHeld(value)
	}, [value, hold])
	return held
}
