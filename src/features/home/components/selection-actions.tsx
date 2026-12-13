import { Icon } from "@/lib/components/icon"
import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { useColors } from "@/lib/theme"
import { useHomeStore, useVisibleFiles } from "../store"

export function SelectionActions() {
	const colors = useColors()
	const selected = useHomeStore((state) => state.selected)
	const sharing = useHomeStore((state) => state.sharing)
	const shareError = useHomeStore((state) => state.shareError)
	const share = useHomeStore((state) => state.share)
	const askDelete = useHomeStore((state) => state.askDelete)
	const visible = useVisibleFiles()

	return (
		<view className="rise">
			{shareError ? (
				<view className="snackbar-slot">
					<view className="snackbar">
						<Text>{shareError}</Text>
					</view>
				</view>
			) : null}
			<view className="actions">
				<Button
					variant="danger"
					className="btn--grow"
					label="Delete selected"
					disabled={sharing}
					onClick={() =>
						askDelete(visible.filter((file) => selected.has(file.id)))
					}
				>
					<view className="btn__icon">
						<Icon name="trash" size={20} color={colors.onDanger} />
					</view>
					<Text>Delete</Text>
				</Button>
				<view className="actions__gap" />
				<Button
					className="btn--grow"
					label="Share selected as PDF"
					disabled={sharing}
					onClick={share}
				>
					<view className="btn__icon">
						<Icon name="share" size={20} color={colors.onPrimary} />
					</view>
					<Text>{sharing ? "Preparing…" : "Share PDF"}</Text>
				</Button>
			</view>
		</view>
	)
}
