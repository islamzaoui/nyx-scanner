// `bun run build [--release]`: builds the bundle and the APK.
import { apkPath, build, variantFromArgs } from "./android.ts"

const variant = variantFromArgs()
await build(variant)
console.log(`\nBuilt ${apkPath(variant)}`)
