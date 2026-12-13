import { createFileRoute } from "@tanstack/react-router"
import { closeCrop } from "@/features/crop/actions"
import { CropActions } from "@/features/crop/components/crop-actions"
import { CropStage } from "@/features/crop/components/crop-stage"
import { Tool } from "@/lib/components/tool"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"

export const Route = createFileRoute("/crop")({
	component: CropScreen
})

function CropScreen() {
	useBack(closeCrop)

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" onClick={closeCrop} />
				<view className="appbar__title">
					<Text>Crop</Text>
				</view>
			</Bar>
			<CropStage />
			<CropActions />
		</Screen>
	)
}
