import { Sheet, SheetItem } from "@/lib/components/ui/sheet"
import { useT } from "@/lib/i18n"
import { SAVE_ACTIONS } from "../constants"
import { useExportStore } from "../store"

export function SaveSheet() {
	const t = useT()
	const open = useExportStore((state) => state.saveOpen)
	const closeSave = useExportStore((state) => state.closeSave)
	const run = useExportStore((state) => state.run)

	return (
		<Sheet open={open} title={t("export.saveToDevice")} onClose={closeSave}>
			{SAVE_ACTIONS.map((action) => (
				<SheetItem
					key={action.kind}
					icon={action.icon}
					label={action.label(t)}
					hint={action.hint(t)}
					onClick={() => run(action)}
				/>
			))}
		</Sheet>
	)
}
