import { type ReactNode, useState } from "@lynx-js/react"

export interface Size {
	width: number
	height: number
}

/** Scale that keeps an aspect-fitted image inside its box when on its side. */
function sidewaysScale(box: Size, image: Size) {
	const upright = Math.min(box.width / image.width, box.height / image.height)
	const sideways = Math.min(box.width / image.height, box.height / image.width)
	return sideways / upright
}

/**
 * Turns an upright image to `rotation` degrees in the view, animating changes.
 * The image itself is never swapped, so both orientations cannot show at once.
 */
export function Turnable({
	rotation,
	image,
	children
}: {
	rotation: number
	/** Natural size of the image in `children`, once known. */
	image: Size | undefined
	children: ReactNode
}) {
	const [box, setBox] = useState<Size>()
	// The angle accumulates, so 0 -> 270 is one quarter turn back, not three on.
	const [turn, setTurn] = useState({ angle: rotation, turned: false })
	const delta = ((((rotation - turn.angle) % 360) + 540) % 360) - 180
	if (delta !== 0) setTurn({ angle: turn.angle + delta, turned: true })

	const sideways = Math.abs(turn.angle % 180) === 90
	const scale = sideways && box && image ? sidewaysScale(box, image) : 1

	return (
		<view
			className="full"
			bindlayoutchange={(event) => {
				const { width, height } = event.detail
				setBox({ width, height })
			}}
		>
			<view
				// Only after a turn: a page opened already rotated must not spin in.
				className={turn.turned ? "full turnable" : "full"}
				style={{ transform: `rotate(${turn.angle}deg) scale(${scale})` }}
			>
				{children}
			</view>
		</view>
	)
}
