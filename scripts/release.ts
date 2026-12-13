// Tegami plugin that releases the app: it versions it from `package.json`, builds the
// release APK and attaches it to the GitHub release of its `v<version>` tag.
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { $ } from "bun"
import {
	PackagePublishTask,
	PublishTask,
	type PublishTaskContext,
	type TegamiPlugin,
	WorkspacePackage
} from "tegami"
import { apkPath, root } from "./android.ts"

/** The app, versioned by the `version` of the root `package.json`. */
export class AndroidApp extends WorkspacePackage {
	readonly manager = "android"
	readonly name: string
	readonly path = root
	version: string

	constructor(name: string, version: string) {
		super()
		this.name = name
		this.version = version
	}
}

const manifestPath = join(root, "package.json")

export const releaseTag = (version: string) => `v${version}`

const releaseApk = (app: AndroidApp) =>
	join(root, "dist", `${app.name}-${releaseTag(app.version)}.apk`)

/** Builds the release APK, signed with the key `android/app/build.gradle.kts` reads from the environment. */
class BuildApkTask extends PackagePublishTask<AndroidApp> {
	description = "Build the release APK."

	async publish() {
		if (process.env.CI && !process.env.NYX_KEYSTORE_FILE)
			throw new Error(
				"NYX_KEYSTORE_FILE is not set: refusing to release an APK signed with the debug key."
			)
		await $`bun run build --release`.cwd(root)
		await mkdir(join(root, "dist"), { recursive: true })
		await copyFile(apkPath("release"), releaseApk(this.pkg))
		return { type: "published" as const }
	}
}

/** Uploads the APK to the GitHub release, once the github plugin has created it. */
class UploadApkTask extends PublishTask {
	name = "android:upload-apk"
	description = "Attach the release APK to the GitHub release."
	readonly app: AndroidApp
	readonly repo: string
	readonly build: BuildApkTask

	constructor(app: AndroidApp, repo: string, build: BuildApkTask) {
		super()
		this.app = app
		this.repo = repo
		this.build = build
	}

	link({ plan }: PublishTaskContext) {
		this.wait.push(this.build)
		for (const task of plan.tasks)
			if (task.name === "github:release") this.wait.push(task)
	}

	async run({ plan }: PublishTaskContext) {
		if (plan.options.dryRun) return
		for (const task of this.wait) {
			const result = task.getResult()
			if (result?.status === "failed") throw result.error
		}
		const tag = releaseTag(this.app.version)
		await $`gh release upload ${tag} ${releaseApk(this.app)} --clobber --repo ${this.repo}`
	}

	/** Pending until the release has the APK, so a failed upload is retried by the next run. */
	async status() {
		const tag = releaseTag(this.app.version)
		const name = `${this.app.name}-${tag}.apk`
		const assets =
			await $`gh release view ${tag} --repo ${this.repo} --json assets --jq .assets[].name`
				.quiet()
				.nothrow()
		if (assets.exitCode !== 0) return "pending"
		return assets.stdout.toString().split("\n").includes(name)
			? "done"
			: "pending"
	}
}

export function android({ repo }: { repo: string }): TegamiPlugin {
	let app: AndroidApp | undefined
	// The npm plugin rewrites `package.json` with its own indentation, so the bump is applied
	// to the text read at resolve time instead.
	let manifestText = ""

	return {
		name: "android",
		// After the npm plugin, to take the root package over from it.
		enforce: "post",
		async resolve() {
			manifestText = await readFile(manifestPath, "utf8")
			const manifest = JSON.parse(manifestText) as {
				name: string
				version: string
			}
			// The app is not an npm package: keep the npm plugin from versioning or publishing it.
			this.graph.delete(`npm:${manifest.name}`)
			app = new AndroidApp(manifest.name, manifest.version)
			this.graph.add(app)
		},
		async applyDraft(draft) {
			if (!app) return
			const bumped = draft.getPackageDraft(app.id)?.bumpVersion(app)
			if (!bumped) return
			app.version = bumped
			await writeFile(
				manifestPath,
				manifestText.replace(/("version":\s*)"[^"]*"/, `$1"${bumped}"`)
			)
		},
		initPublishPlan({ plan }) {
			if (!app) return
			const packagePlan = plan.packages.get(app.id)
			if (!packagePlan) return
			packagePlan.git ??= {}
			packagePlan.git.tag = releaseTag(app.version)
		},
		publishPreflight({ pkg }) {
			if (pkg instanceof AndroidApp) return { shouldPublish: true }
		},
		publishTasks({ plan }) {
			if (!app || !plan.getPackagesToPublish().includes(app)) return
			const build = new BuildApkTask(app)
			return [build, new UploadApkTask(app, repo, build)]
		}
	}
}
