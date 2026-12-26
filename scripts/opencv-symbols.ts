// The JNI functions libopencv_java4.so has to export, read from the app's Kotlin sources.
import { join } from "node:path"
import { Glob } from "bun"

const root = join(import.meta.dir, "..")
const kotlin = join(root, "android/app/src/main/java")

export const opencvLibrary = join(
	root,
	"android/app/src/main/jniLibs/arm64-v8a/libopencv_java4.so"
)

const classes = { Core: "core_Core", Imgproc: "imgproc_Imgproc" }

/** JNI name prefixes of the `Core` and `Imgproc` functions the app calls, in every overload. */
export async function calledSymbols(): Promise<string[]> {
	// OpenCVLoader calls this one while loading.
	const symbols = new Set(["Java_org_opencv_core_Core_getBuildInformation_1"])
	for await (const file of new Glob("**/*.kt").scan(kotlin)) {
		const source = await Bun.file(join(kotlin, file)).text()
		for (const [, owner, name] of source.matchAll(
			/\b(Core|Imgproc)\.([A-Za-z]\w*)\(/g
		)) {
			const mangled = name.replaceAll("_", "_1")
			symbols.add(
				`Java_org_opencv_${classes[owner as keyof typeof classes]}_${mangled}_1`
			)
		}
	}
	return [...symbols].sort()
}

/** Exits if the packaged library lacks a function the app calls, which would only crash at runtime. */
export async function checkOpencv(): Promise<void> {
	const library = Buffer.from(await Bun.file(opencvLibrary).bytes())
	const missing = (await calledSymbols()).filter(
		(symbol) => !library.includes(symbol)
	)
	if (missing.length === 0) return
	console.error(
		`${opencvLibrary} lacks functions the app calls. Run \`bun run opencv\` and commit it.\n${missing.join("\n")}`
	)
	process.exit(1)
}
