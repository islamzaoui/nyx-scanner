import { createFileRoute } from "@tanstack/react-router"

import { FilterScreen } from "../screens/filter-screen.js"

export const Route = createFileRoute("/filter")({
	component: FilterScreen
})
