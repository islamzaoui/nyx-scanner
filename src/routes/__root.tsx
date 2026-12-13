import { createRootRoute, Outlet } from "@tanstack/react-router"

import { useBindRouter } from "@/lib/navigation"

export const Route = createRootRoute({
	component: RootLayout
})

function RootLayout() {
	useBindRouter()
	return (
		<view className="app">
			<Outlet />
		</view>
	)
}
