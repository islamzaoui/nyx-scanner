import { Text } from "@/lib/components/ui/text"
import { useExportStore } from "../store"

export function ExportStatus() {
	const status = useExportStore((state) => state.status)

	return (
		<view className="snackbar-slot">
			{status ? (
				<view key={status} className="snackbar rise">
					<Text>{status}</Text>
				</view>
			) : null}
		</view>
	)
}
