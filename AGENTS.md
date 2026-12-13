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

- `bun test` - Run the tests with Rstest

## Debugging

- `agent-lynx` debugs a running Lynx page. Use it to inspect the UI, read logs, and interact with elements. The `lynx-devtool` skill lists the commands.

## Related Docs

- Rsbuild: <https://rsbuild.rs/llms.txt>

- Rspack: <https://rspack.rs/llms.txt>

## Tools

### Biome

- Run `bun lint` to check line & formatting issues
- Run `bun lint:fix` to fix lint & formatting issues
