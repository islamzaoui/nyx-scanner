import { Icon } from "@/lib/components/icon"
import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useColors } from "@/lib/theme"
import { SHARE } from "../constants"
import { useExportStore } from "../store"

export function ExportActions() {
	const t = useT()
	const colors = useColors()
	const busy = useExportStore((state) => state.busy !== null)
	const openSave = useExportStore((state) => state.openSave)
	const run = useExportStore((state) => state.run)

	return (
		<view className="actions">
			<Button
				variant="tonal"
				className="btn--grow"
				label={t("export.saveToDevice")}
				disabled={busy}
				onClick={openSave}
			>
				<view className="btn__icon">
					<Icon name="download" size={20} />
				</view>
				<Text>{t("common.save")}</Text>
			</Button>
			<view className="actions__gap" />
			<Button
				className="btn--grow"
				label={SHARE.label(t)}
				disabled={busy}
				onClick={() => run(SHARE)}
			>
				<view className="btn__icon">
					<Icon name="share" size={20} color={colors.onPrimary} />
				</view>
				<Text>{t("export.sharePdf")}</Text>
			</Button>
		</view>
	)
}
