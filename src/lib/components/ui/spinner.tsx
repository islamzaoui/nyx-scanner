import { clsx } from "clsx"

/** CSS-animated ring; runs on the main thread, so no JS frames are burned. */
export function Spinner({ size }: { size?: "small" | "large" }) {
	return <view className={clsx("spinner", size && `spinner--${size}`)} />
}
