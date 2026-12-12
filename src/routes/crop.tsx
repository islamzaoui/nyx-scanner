import { createFileRoute } from "@tanstack/react-router"

import { CropScreen } from "../screens/crop-screen.js"

export const Route = createFileRoute("/crop")({
	component: CropScreen
})
