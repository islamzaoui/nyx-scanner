import { Icon } from "@/lib/components/icon"
import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { colors } from "@/lib/theme"
import { useHomeStore } from "../store"

export function ScanButton() {
	const scan = useHomeStore((state) => state.scan)

	return (
		<view className="fab pop">
			<Button className="btn--fab" label="Scan" onClick={scan}>
				<view className="btn__icon">
					<Icon name="camera" color={colors.onPrimary} />
				</view>
				<Text>Scan</Text>
			</Button>
		</view>
	)
}
