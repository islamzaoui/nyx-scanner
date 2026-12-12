import "@lynx-js/react/debug"
// Provides URLSearchParams, which TanStack Router relies on inside Lynx.
import "url-search-params-polyfill"
import { root } from "@lynx-js/react"

import { App } from "./app/App.js"

root.render(<App />)

if (import.meta.webpackHot) {
	import.meta.webpackHot.accept()
}
