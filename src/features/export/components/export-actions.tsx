import { Icon } from "@/lib/components/icon"
import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { useColors } from "@/lib/theme"
import { SHARE } from "../constants"
import { useExportStore } from "../store"

export function ExportActions() {
	const colors = useColors()
	const busy = useExportStore((state) => state.busy !== null)
	const openSave = useExportStore((state) => state.openSave)
	const run = useExportStore((state) => state.run)

	return (
		<view className="actions">
			<Button
				variant="tonal"
				className="btn--grow"
				label="Save to device"
				disabled={busy}
				onClick={openSave}
			>
				<view className="btn__icon">
					<Icon name="download" size={20} />
				</view>
				<Text>Save</Text>
			</Button>
			<view className="actions__gap" />
			<Button
				className="btn--grow"
				label={SHARE.label}
				disabled={busy}
				onClick={() => run(SHARE)}
			>
				<view className="btn__icon">
					<Icon name="share" size={20} color={colors.onPrimary} />
				</view>
				<Text>Share PDF</Text>
			</Button>
		</view>
	)
}
