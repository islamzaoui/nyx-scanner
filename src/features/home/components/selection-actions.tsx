import { Icon } from "@/lib/components/icon"
import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useColors } from "@/lib/theme"
import { useHomeStore, useVisibleFiles } from "../store"

export function SelectionActions() {
	const t = useT()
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
					label={t("home.deleteSelected")}
					disabled={sharing}
					onClick={() =>
						askDelete(visible.filter((file) => selected.has(file.id)))
					}
				>
					<view className="btn__icon">
						<Icon name="trash" size={20} color={colors.onDanger} />
					</view>
					<Text>{t("common.delete")}</Text>
				</Button>
				<view className="actions__gap" />
				<Button
					className="btn--grow"
					label={t("home.shareSelected")}
					disabled={sharing}
					onClick={share}
				>
					<view className="btn__icon">
						<Icon name="share" size={20} color={colors.onPrimary} />
					</view>
					<Text>{sharing ? t("home.preparing") : t("home.sharePdf")}</Text>
				</Button>
			</view>
		</view>
	)
}
