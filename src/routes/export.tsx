import { createFileRoute } from "@tanstack/react-router"

import { ExportScreen } from "../screens/export-screen.js"

export const Route = createFileRoute("/export")({
	component: ExportScreen
})
