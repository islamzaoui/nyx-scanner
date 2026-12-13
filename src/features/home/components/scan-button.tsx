import { Icon } from "@/lib/components/icon"
import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useColors } from "@/lib/theme"
import { useHomeStore } from "../store"

export function ScanButton() {
	const t = useT()
	const colors = useColors()
	const scan = useHomeStore((state) => state.scan)

	return (
		<view className="fab pop">
			<Button className="btn--fab" label={t("home.scan")} onClick={scan}>
				<view className="btn__icon">
					<Icon name="camera" color={colors.onPrimary} />
				</view>
				<Text>{t("home.scan")}</Text>
			</Button>
		</view>
	)
}
