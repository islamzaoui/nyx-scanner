import { useEffect } from "@lynx-js/react"
import { createFileRoute } from "@tanstack/react-router"
import { TransformProgress } from "@/features/transform/components/transform-progress"
import { WarpStage } from "@/features/transform/components/warp-stage"
import { useTransformStore } from "@/features/transform/store"
import { Screen } from "@/lib/components/ui/screen"
import { useBack } from "@/lib/hooks/use-back"
import { useResetOnLeave } from "@/lib/hooks/use-reset-on-leave"

export const Route = createFileRoute("/transform")({
	component: TransformScreen
})

function TransformScreen() {
	const { start, finish, reset } = useTransformStore.getState()
	useBack(finish)
	useResetOnLeave(reset)
	useEffect(start, [])

	return (
		<Screen depth={2}>
			<WarpStage />
			<TransformProgress />
		</Screen>
	)
}
