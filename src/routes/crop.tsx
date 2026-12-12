import { createFileRoute } from "@tanstack/react-router"

import { CropScreen } from "@/screens/crop-screen"

export const Route = createFileRoute("/crop")({
	component: CropScreen
})
