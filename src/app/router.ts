import { createMemoryHistory, createRouter } from "@tanstack/react-router"

import { routeTree } from "../route-tree.generated.js"

// Lynx has no browser History API, so routing runs on an in-memory history.
const memoryHistory = createMemoryHistory({ initialEntries: ["/"] })

export const router = createRouter({
	routeTree,
	history: memoryHistory,
	// `document` is undefined in Lynx, so the router must not auto-detect the server.
	isServer: false
})

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router
	}
}
