import { createRootRoute, Outlet } from "@tanstack/react-router"

import { useBindRouter } from "@/lib/navigation"
import { useTheme } from "@/lib/theme"

export const Route = createRootRoute({
	component: RootLayout
})

function RootLayout() {
	useBindRouter()
	const theme = useTheme((state) => state.theme)
	// The theme class swaps the CSS variables for every screen below it.
	return (
		<view className={`app theme-${theme}`}>
			<Outlet />
		</view>
	)
}
