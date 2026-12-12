import {
	Button,
	DialogBackdrop,
	DialogContent,
	DialogRoot,
	DialogView
} from "@lynx-js/lynx-ui"
import type { ReactNode } from "@lynx-js/react"

interface ConfirmProps {
	show: boolean
	title: string
	action: string
	children?: ReactNode
	onCancel: () => void
	onConfirm: () => void
}

export function Confirm(props: ConfirmProps) {
	return (
		<DialogRoot
			show={props.show}
			onShowChange={(open) => {
				if (!open) props.onCancel()
			}}
		>
			<DialogView className="dialog">
				<DialogBackdrop className="dialog-backdrop" />
				<DialogContent className="dialog-card">
					<text className="dialog-title">{props.title}</text>
					{props.children}
					<view className="dialog-actions">
						<Button className="dialog-button" onClick={props.onCancel}>
							<text className="dialog-button-text">Cancel</text>
						</Button>
						<Button className="dialog-button" onClick={props.onConfirm}>
							<text className="dialog-button-text accent">{props.action}</text>
						</Button>
					</view>
				</DialogContent>
			</DialogView>
		</DialogRoot>
	)
}
