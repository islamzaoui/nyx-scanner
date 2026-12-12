import { createFileRoute } from "@tanstack/react-router"

import { TransformScreen } from "@/screens/transform-screen"

export const Route = createFileRoute("/transform")({
	component: TransformScreen
})
