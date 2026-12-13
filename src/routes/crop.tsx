import { createFileRoute } from "@tanstack/react-router"
import { closeCrop } from "@/features/crop/actions"
import { CropActions } from "@/features/crop/components/crop-actions"
import { CropStage } from "@/features/crop/components/crop-stage"
import { Tool } from "@/lib/components/tool"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"
import { useT } from "@/lib/i18n"

export const Route = createFileRoute("/crop")({
	component: CropScreen
})

function CropScreen() {
	const t = useT()
	useBack(closeCrop)

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" name={t("common.back")} onClick={closeCrop} />
				<view className="appbar__title">
					<Text>{t("crop.title")}</Text>
				</view>
			</Bar>
			<CropStage />
			<CropActions />
		</Screen>
	)
}
