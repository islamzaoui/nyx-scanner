# AGENTS.md

You are an expert in JavaScript, Rspeedy, and Lynx application development. You write maintainable, performant, and accessible code.

## Read in Advance

Read docs below in advance to help you understand the library or frameworks this project depends on.

- Lynx: [llms.txt](https://lynxjs.org/next/llms.txt), **REQUIRED**.
  While dealing with a Lynx task, an agent **MUST** read this doc because it is an entry point of all available docs about Lynx.

## Structure

- `src/routes/*` each export one screen, composed from feature components, wiring `useBack` / `useResetOnLeave`; no state or logic. `src/app.tsx` maps each `Path` to its screen.
- `src/features/<name>/` holds a screen's logic: `store.ts` (zustand state and actions), `constants.ts`, `utils.ts`, `components/`.
- Navigate with `navigate()` from `@/lib/navigation`, in stores and components alike. It is an in-memory path with no history: each screen decides where back leads.
- Per-screen stores are reset on unmount with `useResetOnLeave(store.reset)`.
- `src/lib/` is shared: native bridge, session store, hooks, generic components.

## Commands

- `bun dev` - Start the dev server

- `bun build` - Build the app for production

- `bun preview` - Build the debug APK (`--release` for release), install it and open the app

- `bun run test` - Run the tests with Rstest

- `bun typecheck` - Type-check the scripts and app

- `bun run opencv` - Rebuild the trimmed OpenCV library. Run it after calling a new `Core` or `Imgproc` function

- `bun tegami` - Create a changelog file (see below)

## Debugging

- `agent-lynx` debugs a running Lynx page. Use it to inspect the UI, read logs, and interact with elements. The `lynx-devtool` skill lists the commands.

## Related Docs

- Rsbuild: <https://rsbuild.rs/llms.txt>

- Rspack: <https://rspack.rs/llms.txt>

## Tools

### Biome

- Run `bun lint` to check line & formatting issues
- Run `bun lint:fix` to fix lint & formatting issues

## Writing changelog files

This repo uses [Tegami](https://tegami.fuma-nama.dev/llms.txt) for versioning. Your job here is only to write changelog files, nothing else about the release/publish flow.

Run `bun tegami` to create one (or write it manually). Files go under `.tegami/` as `YYYY-MM-DD-{hash}.md`. See the [changelog format docs](https://tegami.fuma-nama.dev/changelog.md) for full details.

The app is a single Tegami package, `android:nyx-scanner` (see `scripts/release.ts`). It is versioned from `package.json`, and its version becomes the APK's `versionName` and `versionCode`. Always reference it by this ID.

### When to write it

**Leave the changelog for the last commit of the pull request.** The entry sums up the whole PR, so it can only be written once all the changes are done. Don't create or update files under `.tegami/` alongside individual changes or commits: wait until the user says the PR is ready or asks for the changelog, then write it from the full diff against `main` and commit it on its own.

### Entry style

Changelogs render as one bullet per change, grouped under `### Major Changes`, `### Minor Changes` and `### Patch Changes`, each linked to its PR. The renderer lives in `scripts/changelog.ts` and is used for `CHANGELOG.md`, the GitHub release notes and the release PR.

**One pull request, one changelog file, one line.** Sum up the whole PR in a single heading:

```text
---
packages:
  "android:nyx-scanner": minor
---

## feat: add a grayscale filter
```

The heading's depth picks the group (and the bump, if frontmatter doesn't set one). Keep the frontmatter bump equal to the heading's level:

| Heading | Group / bump  |
| ------- | ------------- |
| `#`     | Major Changes |
| `##`    | Minor Changes |
| `###`   | Patch Changes |

Write the heading as `type: description`: a lowercase prefix, then a short imperative or present-tense sentence, on one line.

| Prefix      | Use for                                                       |
| ----------- | ------------------------------------------------------------- |
| `breaking:` | a change users have to adapt to (lost data, removed features) |
| `feat:`     | a new feature                                                 |
| `fix:`      | a bug fix                                                     |
| `perf:`     | a performance improvement                                     |
| `chore:`    | internal or build changes users may notice                    |
| `docs:`     | documentation                                                 |

The app is past `1.0`, so breaking changes are major bumps: write them as `# breaking: ...`. Breaking entries are listed first within their group.

**Optional description.** Most entries need only the heading. When users need more than that, such as how to adapt to a breaking change, add a short description under it. It is rendered indented beneath the bullet, and can contain paragraphs, lists and code blocks, but no headings, since each heading becomes its own entry:

```text
---
packages:
  "android:nyx-scanner": major
---

# breaking: store scans in a new format

Scans saved by earlier versions can't be opened. Export them to PDF before updating.
```

Don't add PR or commit links yourself. The renderer appends them from the commit that added the file.

### Rules

- Frontmatter `packages` lists only `"android:nyx-scanner"`
- At most one changelog file in a PR
- Exactly one heading in the body: a single-line `type: description`, optionally followed by a short description
- Never edit `.tegami/publish-lock.yaml`, `CHANGELOG.md` or the `version` in `package.json` directly
