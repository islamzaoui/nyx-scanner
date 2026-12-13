import { memo, type ReactNode } from "@lynx-js/react"

import { useT } from "@/lib/i18n"

import { Button } from "./ui/button"
import { Sheet } from "./ui/sheet"
import { Text } from "./ui/text"

interface ConfirmProps {
	show: boolean
	title: string
	action: string
	destructive?: boolean
	children?: ReactNode
	onCancel: () => void
	onConfirm: () => void
}

/** A bottom sheet with Cancel and one confirming action. */
export const Confirm = memo(function Confirm(props: ConfirmProps) {
	const t = useT()
	return (
		<Sheet open={props.show} title={props.title} onClose={props.onCancel}>
			{props.children ? (
				<view className="sheet__content">{props.children}</view>
			) : null}
			<view className="sheet__actions">
				<Button
					variant="tonal"
					className="btn--grow"
					label={t("common.cancel")}
					onClick={props.onCancel}
				>
					<Text>{t("common.cancel")}</Text>
				</Button>
				<view className="actions__gap" />
				<Button
					variant={props.destructive ? "danger" : "filled"}
					className="btn--grow"
					label={props.action}
					onClick={props.onConfirm}
				>
					<Text>{props.action}</Text>
				</Button>
			</view>
		</Sheet>
	)
})
