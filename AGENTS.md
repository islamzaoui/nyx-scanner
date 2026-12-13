# AGENTS.md

You are an expert in JavaScript, Rspeedy, and Lynx application development. You write maintainable, performant, and accessible code.

## Read in Advance

Read docs below in advance to help you understand the library or frameworks this project depends on.

- Lynx: [llms.txt](https://lynxjs.org/next/llms.txt), **REQUIRED**.
  While dealing with a Lynx task, an agent **MUST** read this doc because it is an entry point of all available docs about Lynx.

## Structure

- `src/routes/*` declare a route and compose its screen from feature components, wiring `useBack` / `useResetOnLeave`; no state or logic.
- `src/features/<name>/` holds a screen's logic: `store.ts` (zustand state and actions), `constants.ts`, `utils.ts`, `components/`.
- Stores navigate with `navigate()` from `@/lib/navigation`, not `useNavigate`.
- Per-screen stores are reset on unmount with `useResetOnLeave(store.reset)`.
- `src/lib/` is shared: native bridge, session store, hooks, generic components.

## Commands

- `bun dev` - Start the dev server

- `bun build` - Build the app for production

- `bun preview` - Build the debug APK (`--release` for release), install it and open the app

- `bun run test` - Run the tests with Rstest

- `bun typecheck` - Type-check the scripts and app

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

The app is a single Tegami package, `android:nyx-scanner` (see `scripts/release.ts`). It is versioned from `package.json`, and its version becomes the APK's `versionName` and `versionCode`. Always reference it by this ID:

```text
---
packages:
  "android:nyx-scanner": minor
---

## feat: add a grayscale filter
```

### Entry style

Changelogs render as one bullet per change, grouped under `### Major Changes`, `### Minor Changes` and `### Patch Changes`, each linked to its PR. The renderer lives in `scripts/changelog.ts` and is used for both `CHANGELOG.md` and GitHub release notes.

**Every heading is one change** and becomes one bullet. Its depth picks the group (and the bump, if frontmatter doesn't set one):

| Heading | Group / bump  |
| ------- | ------------- |
| `#`     | Major Changes |
| `##`    | Minor Changes |
| `###`   | Patch Changes |

Write the heading as `type: description`: a lowercase prefix, then a short imperative or present-tense sentence. Use one line per change. Don't add a topic heading that lists several changes as bullets.

| Prefix      | Use for                                                       |
| ----------- | ------------------------------------------------------------- |
| `breaking:` | a change users have to adapt to (lost data, removed features) |
| `feat:`     | a new feature                                                 |
| `fix:`      | a bug fix                                                     |
| `perf:`     | a performance improvement                                     |
| `chore:`    | internal or build changes users may notice                    |
| `docs:`     | documentation                                                 |

The app is still `0.x`, so breaking changes are minor bumps: write them as `## breaking: ...`, not `#`. Breaking entries are listed first within their group. Keep the frontmatter bump equal to the highest heading in the file.

Text under a heading is optional. It's indented under the bullet, so use it only for a short clarification.

Don't add PR or commit links yourself. The renderer appends them from the commit that added the file: `(#123)` from a squash-merge subject, otherwise the short hash.

### Rules

- Frontmatter `packages` lists only `"android:nyx-scanner"`
- At least one heading in the body; each heading is a single `type: description` change
- Never edit `.tegami/publish-lock.yaml`, `CHANGELOG.md` or the `version` in `package.json` directly
