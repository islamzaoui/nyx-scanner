import { createFileRoute } from "@tanstack/react-router"

import { CaptureScreen } from "../screens/capture-screen.js"

export const Route = createFileRoute("/capture")({
	component: CaptureScreen
})
