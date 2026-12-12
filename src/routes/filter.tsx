import { createFileRoute } from "@tanstack/react-router"

import { FilterScreen } from "@/screens/filter-screen"

export const Route = createFileRoute("/filter")({
	component: FilterScreen
})
