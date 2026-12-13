// `bun preview [--release]`: builds the APK, installs it and opens the app.
import { build, install, launch, variantFromArgs } from "./android.ts"

const variant = variantFromArgs()
await build(variant)
await install(variant)
await launch(variant)
