import { Button as Pressable } from "@lynx-js/lynx-ui"
import { clsx } from "clsx"

import { Icon, type IconName } from "@/lib/components/icon"
import { Logo } from "@/lib/components/logo"
import { Sidebar } from "@/lib/components/ui/sidebar"
import { Text } from "@/lib/components/ui/text"
import { useColors, useTheme } from "@/lib/theme"
import { AUTHOR, AUTHOR_URL, ISSUES_URL, REPO_URL } from "../constants"
import { useHomeStore } from "../store"

export function HomeSidebar() {
	const open = useHomeStore((state) => state.sidebarOpen)
	const closeSidebar = useHomeStore((state) => state.closeSidebar)
	const openLink = useHomeStore((state) => state.openLink)

	return (
		<Sidebar open={open} onClose={closeSidebar}>
			<view className="side">
				<view className="side__head">
					<Logo size={48} />
					<view className="side__brand">
						<Text className="side__name">Nyx Scanner</Text>
						<Text className="side__tagline">Scan, clean up, share</Text>
					</view>
				</view>

				<Text className="side__label">Appearance</Text>
				<ThemeItem />

				<view className="fill" />

				<SideItem
					icon="feedback"
					label="Report an issue"
					hint="Bugs, ideas or suggestions"
					onClick={() => openLink(ISSUES_URL)}
				/>
				<SideItem
					icon="code"
					label="Source code"
					hint="Browse it on GitHub"
					onClick={() => openLink(REPO_URL)}
				/>

				<view className="side__foot">
					<view className="side__copy-row">
						<Text className="side__copy">© {new Date().getFullYear()} </Text>
						<Pressable
							className="side__author"
							onClick={() => openLink(AUTHOR_URL)}
							buttonProps={{
								"accessibility-element": true,
								"accessibility-label": `${AUTHOR}, open website`
							}}
						>
							<Text className="side__link">{AUTHOR}</Text>
						</Pressable>
						<Text className="side__copy"> · GPL-3.0</Text>
					</view>
				</view>
			</view>
		</Sidebar>
	)
}

interface SideItemProps {
	icon: IconName
	label: string
	hint: string
	onClick: () => void
}

/** A sidebar row that opens a link outside the app. */
function SideItem({ icon, label, hint, onClick }: SideItemProps) {
	const colors = useColors()
	return (
		<Pressable
			className="side-item"
			onClick={onClick}
			buttonProps={{
				"accessibility-element": true,
				"accessibility-label": label
			}}
		>
			<Icon name={icon} size={22} color={colors.primary} />
			<view className="side-item__body">
				<Text className="side-item__label">{label}</Text>
				<Text className="side-item__hint">{hint}</Text>
			</view>
			<Icon name="external" size={16} color={colors.dim} />
		</Pressable>
	)
}

function ThemeItem() {
	const colors = useColors()
	const dark = useTheme((state) => state.theme === "dark")
	const toggle = useTheme((state) => state.toggle)

	return (
		<Pressable
			className="side-item"
			onClick={toggle}
			buttonProps={{
				"accessibility-element": true,
				"accessibility-label": dark ? "Dark mode, on" : "Dark mode, off"
			}}
		>
			<Icon name={dark ? "moon" : "sun"} size={22} color={colors.primary} />
			<view className="side-item__body">
				<Text className="side-item__label">Dark mode</Text>
				<Text className="side-item__hint">{dark ? "On" : "Off"}</Text>
			</view>
			<view className={clsx("switch", dark && "switch--on")}>
				<view className="switch__thumb" />
			</view>
		</Pressable>
	)
}
