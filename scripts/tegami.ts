import { type TegamiContext, tegami } from "tegami"
import { runCli } from "tegami/cli"
import { github } from "tegami/plugins/github"
import { changelogGenerator, releaseNotes } from "./changelog.ts"
import { AndroidApp, android, releaseTag } from "./release.ts"

const repo = "islamzaoui/nyx-scanner"

/** `chore: release v1.2.3`, read from the app's already-bumped version. */
function releaseTitle(this: TegamiContext) {
	const app = this.graph.getPackages().find((pkg) => pkg instanceof AndroidApp)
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
				create() {
					return { title: releaseTitle.call(this) }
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
