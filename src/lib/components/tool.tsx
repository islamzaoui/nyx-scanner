import { Button as Pressable } from "@lynx-js/lynx-ui"
import { clsx } from "clsx"

import { Icon, type IconName } from "./icon"
import { Text } from "./ui/text"

interface ToolProps {
	icon: IconName
	/** Caption under the icon. */
	label?: string
	/** Accessibility label; defaults to the caption, then the icon name. */
	name?: string
	disabled?: boolean
	color?: string
	onClick: () => void
}

/** An icon button, with a caption when used in a toolbar. */
export function Tool({
	icon,
	label,
	name,
	disabled,
	color,
	onClick
}: ToolProps) {
	return (
		<Pressable
			className={clsx("icon-btn", label && "icon-btn--labelled")}
			disabled={disabled ?? false}
			onClick={onClick}
			buttonProps={{
				"accessibility-element": true,
				"accessibility-label": name ?? label ?? icon
			}}
		>
			<Icon name={icon} {...(color ? { color } : {})} />
			{label ? <Text>{label}</Text> : null}
		</Pressable>
	)
}
