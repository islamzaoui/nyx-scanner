// Shared steps for the package.json scripts that build, install and serve the app.
import { join } from "node:path"
import { $ } from "bun"
import { checkOpencv } from "./opencv-symbols.ts"

export const root = join(import.meta.dir, "..")
$.cwd(root)

export const devPort = 3000
export const devBundleUrl = `http://localhost:${devPort}/main.lynx.bundle`

/**
 * Each variant is its own app, so all three install side by side:
 * dev ("NyxScanner (dev)") loads from `bun dev`, debug ("NyxScanner (debug)") and
 * release ("NyxScanner") run their packaged bundle.
 */
export type Variant = "dev" | "debug" | "release"

const appIds: Record<Variant, string> = {
	dev: "dev.islamzaoui.nyxscanner.dev",
	debug: "dev.islamzaoui.nyxscanner.debug",
	release: "dev.islamzaoui.nyxscanner"
}

export const variantFromArgs = (): Variant =>
	Bun.argv.includes("--release") ? "release" : "debug"

/** Runs a shell command, and exits with its code if it fails. */
export async function run(command: $.ShellPromise): Promise<void> {
	const { exitCode } = await command.nothrow()
	if (exitCode !== 0) process.exit(exitCode)
}

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1)

/** Builds the APK; debug and release first build the JS bundle they package. */
export async function build(variant: Variant): Promise<void> {
	await checkOpencv()
	if (variant !== "dev")
		await run($`${join(root, "node_modules/.bin/rspeedy")} build`)
	const task = `assemble${capitalize(variant)}`
	await run($`${join(root, "android/gradlew")} -p android ${task}`)
}

export const apkPath = (variant: Variant) =>
	join(root, `android/app/build/outputs/apk/${variant}/app-${variant}.apk`)

export const hasDevice = async () =>
	(await $`adb get-state`.quiet().nothrow()).exitCode === 0

/** Lets the phone reach the dev server on its own `localhost` over USB. */
export async function reverseDevPort(): Promise<boolean> {
	const port = `tcp:${devPort}`
	return (await $`adb reverse ${port} ${port}`.nothrow()).exitCode === 0
}

export async function install(variant: Variant): Promise<void> {
	await run($`adb install -r ${apkPath(variant)}`)
}

export async function launch(variant: Variant): Promise<void> {
	await run(
		$`adb shell am start -n ${appIds[variant]}/dev.islamzaoui.nyxscanner.MainActivity`
	)
}
