import type { ComponentType } from "@lynx-js/react"

import { useLocale } from "@/lib/i18n"
import { type Path, usePath } from "@/lib/navigation"
import { useTheme } from "@/lib/theme"
import { CaptureScreen } from "@/routes/capture"
import { CropScreen } from "@/routes/crop"
import { ExportScreen } from "@/routes/export"
import { FilterScreen } from "@/routes/filter"
import { HomeScreen } from "@/routes/index"
import { ReorderScreen } from "@/routes/reorder"
import { TransformScreen } from "@/routes/transform"

import "@/styles/app.css"

const screens: Record<Path, ComponentType> = {
	"/": HomeScreen,
	"/capture": CaptureScreen,
	"/transform": TransformScreen,
	"/filter": FilterScreen,
	"/crop": CropScreen,
	"/reorder": ReorderScreen,
	"/export": ExportScreen
}

export function App() {
	const CurrentScreen = screens[usePath()]
	const theme = useTheme((state) => state.theme)
	const dir = useLocale((state) => state.dir)
	// The theme class swaps the CSS variables for every screen below it; the
	// direction class sets `direction`, which every screen inherits.
	return (
		<view className={`app theme-${theme} dir-${dir}`}>
			<CurrentScreen />
		</view>
	)
}
