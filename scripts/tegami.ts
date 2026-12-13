import { tegami } from "tegami"
import { runCli } from "tegami/cli"
import { github } from "tegami/plugins/github"
import { changelogGenerator, releaseNotes } from "./changelog.ts"
import { android } from "./release.ts"

const repo = "islamzaoui/nyx-scanner"

const paper = tegami({
	generator: changelogGenerator(repo),
	plugins: [
		github({
			repo,
			release: {
				create: releaseNotes(repo)
			},
			versionPr: {
				base: "main"
			}
		}),
		android({ repo })
	]
})

await runCli(paper)
