import { clsx } from "clsx"

export function Skeleton({ className }: { className?: string }) {
	return <view className={clsx("skeleton", className)} />
}
