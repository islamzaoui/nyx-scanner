import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import { pluginReactLynx } from "@lynx-js/react-rsbuild-plugin"
import { defineConfig } from "@lynx-js/rspeedy"
import { pluginBabel } from "@rsbuild/plugin-babel"
import { pluginTypeCheck } from "@rsbuild/plugin-type-check"
import { tanstackRouter } from "@tanstack/router-plugin/rspack"

const require = createRequire(import.meta.url)
const srcDir = fileURLToPath(new URL("./src", import.meta.url))

export default defineConfig({
	server: {
		// The debug APK reaches the dev server, and its HMR socket, through `adb reverse tcp:3000`.
		host: "localhost",
		port: 3000,
		strictPort: true
	},
	output: {
		// The APK packages only the bundle, so images must be inlined into it.
		dataUriLimit: 1024 * 1024
	},
	source: {
		alias: {
			"@": srcDir,
			// TanStack Router calls `React.startTransition`, which the compat layer provides.
			react$: require.resolve("@lynx-js/react/compat")
		}
	},
	tools: {
		rspack: {
			plugins: [
				// File-based routing: generates `src/route-tree.generated.ts` from `src/routes`.
				tanstackRouter({
					target: "react",
					generatedRouteTree: "./src/route-tree.generated.ts"
				})
			]
		}
	},
	plugins: [
		pluginReactLynx({
			// lynx-ui's SwipeAction (delete on the home list) needs the gesture system.
			enableNewGesture: true,
			// Arabic sets `direction: rtl` on the root; only `direction` inherits,
			// so logical properties (margin-inline-start, ...) flip on every screen.
			enableCSSInheritance: true,
			customCSSInheritanceList: ["direction"]
		}),
		pluginBabel({
			include: /\.(?:jsx|tsx)$/,
			babelLoaderOptions(_options, { addPlugins }) {
				// ReactLynx currently supports only React Compiler target 17.
				addPlugins([["babel-plugin-react-compiler", { target: "17" }]])
			}
		}),
		// The root tsconfig only holds references: check the app's own, which also
		// fails the build on a missing translation.
		pluginTypeCheck({
			tsCheckerOptions: { typescript: { configFile: "./tsconfig.app.json" } }
		})
	]
})
