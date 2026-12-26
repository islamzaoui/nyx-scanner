import { Button as Pressable } from "@lynx-js/lynx-ui"
import { clsx } from "clsx"

import { Icon, type IconName } from "@/lib/components/icon"
import { Logo } from "@/lib/components/logo"
import { Sidebar } from "@/lib/components/ui/sidebar"
import { Text } from "@/lib/components/ui/text"
import { ENDONYMS, useLocale, useT } from "@/lib/i18n"
import { useColors, useTheme } from "@/lib/theme"
import { AUTHOR, AUTHOR_URL, ISSUES_URL, REPO_URL } from "../constants"
import { useHomeStore } from "../store"

export function HomeSidebar() {
	const open = useHomeStore((state) => state.sidebarOpen)
	const closeSidebar = useHomeStore((state) => state.closeSidebar)

	return (
		<Sidebar open={open} onClose={closeSidebar}>
			<SidebarContent />
		</Sidebar>
	)
}

/** Its own component, so it renders only while the sidebar is shown. */
function SidebarContent() {
	const t = useT()
	const openLink = useHomeStore((state) => state.openLink)

	return (
		<view className="side">
			<view className="side__head">
				<Logo size={48} />
				<view className="side__brand">
					<Text className="side__name">NyxScanner</Text>
					<Text className="side__tagline">{t("side.tagline")}</Text>
				</view>
			</view>

			<Text className="side__label">{t("side.appearance")}</Text>
			<ThemeItem />
			<LanguageItem />

			<view className="fill" />

			<SideItem
				icon="feedback"
				label={t("side.report")}
				hint={t("side.reportHint")}
				onClick={() => openLink(ISSUES_URL)}
			/>
			<SideItem
				icon="code"
				label={t("side.source")}
				hint={t("side.sourceHint")}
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
							"accessibility-label": t("side.author", { author: AUTHOR })
						}}
					>
						<Text className="side__link">{AUTHOR}</Text>
					</Pressable>
					<Text className="side__copy"> · GPL-3.0</Text>
				</view>
			</view>
		</view>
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
	const t = useT()
	const colors = useColors()
	const dark = useTheme((state) => state.theme === "dark")
	const toggle = useTheme((state) => state.toggle)
	const state = dark ? t("side.on") : t("side.off")

	return (
		<Pressable
			className="side-item"
			onClick={toggle}
			buttonProps={{
				"accessibility-element": true,
				"accessibility-label": dark
					? t("side.darkModeOn")
					: t("side.darkModeOff")
			}}
		>
			<Icon name={dark ? "moon" : "sun"} size={22} color={colors.primary} />
			<view className="side-item__body">
				<Text className="side-item__label">{t("side.darkMode")}</Text>
				<Text className="side-item__hint">{state}</Text>
			</view>
			<view className={clsx("switch", dark && "switch--on")}>
				<view className="switch__thumb" />
			</view>
		</Pressable>
	)
}

/** Shows the language in use; opens the sheet that changes it. */
function LanguageItem() {
	const t = useT()
	const colors = useColors()
	const setting = useLocale((state) => state.setting)
	const openLanguage = useHomeStore((state) => state.openLanguage)
	const current =
		setting === "system" ? t("language.system") : ENDONYMS[setting]

	return (
		<Pressable
			className="side-item"
			onClick={openLanguage}
			buttonProps={{
				"accessibility-element": true,
				"accessibility-label": t("side.languageState", {
					language: current
				})
			}}
		>
			<Icon name="globe" size={22} color={colors.primary} />
			<view className="side-item__body">
				<Text className="side-item__label">{t("side.language")}</Text>
				<Text className="side-item__hint">{current}</Text>
			</view>
		</Pressable>
	)
}
