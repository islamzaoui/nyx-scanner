// `bun dev`: builds and installs the dev app, serves it the bundle with hot reload, and opens it.
import { join } from "node:path"
import {
	build,
	devBundleUrl,
	devPort,
	hasDevice,
	install,
	launch,
	reverseDevPort,
	root
} from "./android.ts"

const device = await hasDevice()
if (device) {
	await build("dev")
	await install("dev")
	await reverseDevPort()
} else {
	console.warn(
		`No device: connect one and run \`adb reverse tcp:${devPort} tcp:${devPort}\`, then open NyxScanner (dev).`
	)
}

const server = Bun.spawn([join(root, "node_modules/.bin/rspeedy"), "dev"], {
	cwd: root,
	stdio: ["inherit", "inherit", "inherit"],
	onExit: (_, exitCode) => process.exit(exitCode ?? 0)
})
for (const signal of ["SIGINT", "SIGTERM"] as const) {
	process.on(signal, () => server.kill(signal))
}

/** Opens the app once the first compile is served, so it does not load before the server is up. */
async function launchWhenServed(): Promise<void> {
	for (;;) {
		try {
			if ((await fetch(devBundleUrl)).ok) return launch("dev")
		} catch {}
		await Bun.sleep(500)
	}
}

if (device) await launchWhenServed()
