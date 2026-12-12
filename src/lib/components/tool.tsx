import { Button } from "@lynx-js/lynx-ui"

import { Icon, type IconName } from "./icon.js"

interface ToolProps {
	icon: IconName
	label?: string
	disabled?: boolean
	color?: string
	onClick: () => void
}

/** An icon button with an optional caption. */
export function Tool({ icon, label, disabled, color, onClick }: ToolProps) {
	return (
		<Button
			className="tool"
			disabled={disabled ?? false}
			onClick={onClick}
			buttonProps={{
				"accessibility-element": true,
				"accessibility-label": label ?? icon
			}}
		>
			<Icon name={icon} color={color ?? "#ffffff"} />
			{label ? <text className="tool-label">{label}</text> : null}
		</Button>
	)
}
