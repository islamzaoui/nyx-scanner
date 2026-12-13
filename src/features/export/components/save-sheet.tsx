import { Sheet, SheetItem } from "@/lib/components/ui/sheet"
import { SAVE_ACTIONS } from "../constants"
import { useExportStore } from "../store"

export function SaveSheet() {
	const open = useExportStore((state) => state.saveOpen)
	const closeSave = useExportStore((state) => state.closeSave)
	const run = useExportStore((state) => state.run)

	return (
		<Sheet open={open} title="Save to device" onClose={closeSave}>
			{SAVE_ACTIONS.map((action) => (
				<SheetItem
					key={action.kind}
					icon={action.icon}
					label={action.label}
					hint={action.hint}
					onClick={() => run(action)}
				/>
			))}
		</Sheet>
	)
}
