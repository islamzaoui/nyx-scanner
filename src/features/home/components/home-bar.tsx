import { Icon } from "@/lib/components/icon"
import { Logo } from "@/lib/components/logo"
import { Tool } from "@/lib/components/tool"
import { Bar } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useColors } from "@/lib/theme"
import { useHomeStore } from "../store"

export function HomeBar() {
	const colors = useColors()
	const empty = useHomeStore((state) => !state.query)
	const setQuery = useHomeStore((state) => state.setQuery)
	const openSidebar = useHomeStore((state) => state.openSidebar)

	return (
		<Bar className="home-bar">
			<view className="home-logo">
				<Logo size={40} />
			</view>
			<view className="home-search">
				<view className="home-search__icon">
					<Icon name="search" size={18} color={colors.dim} />
				</view>
				{/* Native input, not the lynx-ui one: its mount-time ref calls
				    are unimplemented in the test simulator. */}
				<input
					className="home-search__input"
					accessibility-label="Search documents"
					confirm-type="search"
					bindinput={(event) => setQuery(event.detail.value)}
				/>
				{empty ? (
					<view
						className="home-search__placeholder"
						user-interaction-enabled={false}
					>
						<Text className="home-search__placeholder-text">
							Search documents
						</Text>
					</view>
				) : null}
			</view>
			<Tool icon="menu" name="Open menu" onClick={openSidebar} />
		</Bar>
	)
}
