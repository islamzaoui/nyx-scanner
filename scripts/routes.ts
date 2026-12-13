// `bun scripts/routes.ts`: generates `src/route-tree.generated.ts` from `src/routes`, as the build does,
// so a fresh checkout can be type-checked without building first.
import { Generator, getConfig } from "@tanstack/router-generator"
import { root } from "./android.ts"

const config = getConfig(
	{ target: "react", generatedRouteTree: "./src/route-tree.generated.ts" },
	root
)
await new Generator({ config, root, writeRouteFiles: false }).run()
