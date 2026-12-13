import { Progress } from "@/lib/components/ui/progress"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { useTransformStore } from "../store"

export function TransformProgress() {
	const t = useT()
	const step = useTransformStore((state) => state.step)
	const rendered = useTransformStore((state) => state.rendered === state.step)
	const total = useScanSession((state) => state.incoming.length)

	return (
		<view className="progress-panel">
			<Progress value={(step + (rendered ? 1 : 0.5)) / total} />
			<Text className="dim">
				{total > 1
					? t("transform.flatteningStep", { step: step + 1, total })
					: t("transform.flattening")}
			</Text>
		</view>
	)
}
