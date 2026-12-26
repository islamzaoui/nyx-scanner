import { ExportActions } from "@/features/export/components/export-actions"
import { ExportStatus } from "@/features/export/components/export-status"
import { ExportZoom } from "@/features/export/components/export-zoom"
import { PreviewStrip } from "@/features/export/components/preview-strip"
import { SaveSheet } from "@/features/export/components/save-sheet"
import { useExportStore } from "@/features/export/store"
import { Tool } from "@/lib/components/tool"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"
import { useResetOnLeave } from "@/lib/hooks/use-reset-on-leave"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"

// Actions never change. Read outside the component: React Compiler skips
// components that touch a store hook without calling it.
const { back, leave, edit, reset } = useExportStore.getState()

export function ExportScreen() {
	const t = useT()
	const name = useScanSession((state) => state.name)
	useBack(back)
	useResetOnLeave(reset)

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" name={t("common.back")} onClick={leave} />
				<view className="appbar__title">
					<Text maxLines={1}>{name}</Text>
				</view>
				<Tool icon="edit" name={t("export.edit")} onClick={edit} />
			</Bar>
			<PreviewStrip />
			<ExportStatus />
			<ExportActions />
			<SaveSheet />
			<ExportZoom />
		</Screen>
	)
}
