import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { applyCrop, selectWholePhoto } from "../actions"

export function CropActions() {
	const t = useT()
	return (
		<view className="actions">
			<Button variant="tonal" className="btn--grow" onClick={selectWholePhoto}>
				<Text>{t("crop.selectAll")}</Text>
			</Button>
			<view className="actions__gap" />
			<Button
				className="btn--grow"
				label={t("crop.applyLabel")}
				onClick={applyCrop}
			>
				<Text>{t("crop.apply")}</Text>
			</Button>
		</view>
	)
}
