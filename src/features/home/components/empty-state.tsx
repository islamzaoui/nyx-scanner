import { Icon, type IconName } from "@/lib/components/icon"
import { Text } from "@/lib/components/ui/text"
import { useColors } from "@/lib/theme"

interface EmptyStateProps {
	icon: IconName
	title: string
	hint: string
}

/** Centred on the whole screen: the bar floats over it. */
export function EmptyState({ icon, title, hint }: EmptyStateProps) {
	const colors = useColors()
	return (
		<view className="fill center home-empty rise">
			<view className="empty-mark center">
				<Icon name={icon} size={44} color={colors.primary} />
			</view>
			<Text className="title">{title}</Text>
			<Text className="dim">{hint}</Text>
		</view>
	)
}
