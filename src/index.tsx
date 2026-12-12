import "@lynx-js/react/debug"
// Must run before the router, which calls browser globals.
import "./app/polyfills.js"
// Provides URLSearchParams, which TanStack Router relies on inside Lynx.
import "url-search-params-polyfill"
import { root } from "@lynx-js/react"

import { App } from "./app/App.js"

root.render(<App />)

if (import.meta.webpackHot) {
	import.meta.webpackHot.accept()
}
