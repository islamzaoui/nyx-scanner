import { fileURLToPath } from "node:url"
import { pluginReactLynx } from "@lynx-js/react-rsbuild-plugin"
import { defineConfig } from "@lynx-js/rspeedy"
import { pluginBabel } from "@rsbuild/plugin-babel"
import { pluginTypeCheck } from "@rsbuild/plugin-type-check"

const srcDir = fileURLToPath(new URL("./src", import.meta.url))

export default defineConfig({
	server: {
		// The debug APK reaches the dev server, and its HMR socket, through `adb reverse tcp:3000`.
		host: "localhost",
		port: 3000,
		strictPort: true
	},
	output: {
		// The APK packages `dist/static` next to the bundle, where Fresco reads it.
		// Production only: in dev, assets come from the dev server.
		assetPrefix: "asset:///"
	},
	source: {
		alias: {
			"@": srcDir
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
