import { Button } from "@/lib/components/ui/button"
import { Text } from "@/lib/components/ui/text"
import { applyCrop, selectWholePhoto } from "../actions"

export function CropActions() {
	return (
		<view className="actions">
			<Button variant="tonal" className="btn--grow" onClick={selectWholePhoto}>
				<Text>Select all</Text>
			</Button>
			<view className="actions__gap" />
			<Button className="btn--grow" label="Apply crop" onClick={applyCrop}>
				<Text>Apply</Text>
			</Button>
		</view>
	)
}
