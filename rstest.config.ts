import { createRequire } from "node:module"

import { withLynxConfig } from "@lynx-js/react/testing-library/rstest-config"
import { defineConfig } from "@rstest/core"

const require = createRequire(import.meta.url)

export default defineConfig({
	extends: withLynxConfig(),
	resolve: {
		alias: {
			// Third-party packages (TanStack) import `react` directly; route them to the
			// Lynx runtime so there is only one React instance in tests.
			"react/jsx-runtime$": require.resolve("@lynx-js/react/jsx-runtime"),
			"react/jsx-dev-runtime$": require.resolve(
				"@lynx-js/react/jsx-dev-runtime"
			),
			react$: require.resolve("@lynx-js/react/compat")
		}
	}
})
