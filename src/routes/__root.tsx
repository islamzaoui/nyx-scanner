import { createRootRoute, Outlet } from "@tanstack/react-router"

import { useLocale } from "@/lib/i18n"
import { useBindRouter } from "@/lib/navigation"
import { useTheme } from "@/lib/theme"

export const Route = createRootRoute({
	component: RootLayout
})

function RootLayout() {
	useBindRouter()
	const theme = useTheme((state) => state.theme)
	const dir = useLocale((state) => state.dir)
	// The theme class swaps the CSS variables for every screen below it; the
	// direction class sets `direction`, which every screen inherits.
	return (
		<view className={`app theme-${theme} dir-${dir}`}>
			<Outlet />
		</view>
	)
}
