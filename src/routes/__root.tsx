import { createRootRoute, Outlet } from "@tanstack/react-router"

export const Route = createRootRoute({
	component: RootLayout
})

function RootLayout() {
	return (
		<view className="root">
			<Outlet />
		</view>
	)
}
