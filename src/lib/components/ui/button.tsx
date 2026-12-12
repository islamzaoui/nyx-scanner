import { Button as Pressable } from "@lynx-js/lynx-ui"
import type { ReactNode } from "@lynx-js/react"
import { clsx } from "clsx"

export interface ButtonProps {
	variant?: "filled" | "tonal" | "text" | "danger"
	className?: string
	disabled?: boolean
	/** Accessibility label, needed when the button only holds an icon. */
	label?: string
	children?: ReactNode
	onClick: () => void
}

export function Button({
	variant = "filled",
	className,
	disabled,
	label,
	children,
	onClick
}: ButtonProps) {
	return (
		<Pressable
			className={clsx("btn", `btn--${variant}`, className)}
			disabled={disabled ?? false}
			onClick={onClick}
			buttonProps={
				label
					? { "accessibility-element": true, "accessibility-label": label }
					: {}
			}
		>
			{children}
		</Pressable>
	)
}
