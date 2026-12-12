import { RouterProvider } from "@tanstack/react-router"

import "../styles/app.css"
import { router } from "./router.js"

export function App() {
	return <RouterProvider router={router} />
}
