import { type TegamiContext, tegami } from "tegami"
import { runCli } from "tegami/cli"
import { github } from "tegami/plugins/github"
import { changelogGenerator, releaseNotes, releasePrBody } from "./changelog.ts"
import { AndroidApp, android, releaseTag } from "./release.ts"

const repo = "islamzaoui/nyx-scanner"

const findApp = (context: TegamiContext) =>
	context.graph.getPackages().find((pkg) => pkg instanceof AndroidApp)

/** `chore: release v1.2.3`, read from the app's already-bumped version. */
function releaseTitle(this: TegamiContext) {
	const app = findApp(this)
	return app ? `chore: release ${releaseTag(app.version)}` : undefined
}

const paper = tegami({
	generator: changelogGenerator(repo),
	plugins: [
		github({
			repo,
			release: {
				create: releaseNotes(repo)
			},
			versionPr: {
				base: "main",
				create({ draft }) {
					const title = releaseTitle.call(this)
					const app = findApp(this)
					const entries = app && draft.getPackageDraft(app.id)?.changelogs
					if (!entries) return { title }
					return { title, body: releasePrBody(this, app, entries, repo) }
				},
				commit({ type }) {
					if (type === "version-packages")
						return { title: releaseTitle.call(this) }
				}
			}
		}),
		android({ repo })
	]
})

await runCli(paper)
