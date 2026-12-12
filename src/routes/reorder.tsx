import { createFileRoute } from "@tanstack/react-router"

import { ReorderScreen } from "@/screens/reorder-screen"

export const Route = createFileRoute("/reorder")({
	component: ReorderScreen
})
