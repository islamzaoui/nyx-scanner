import { create } from "zustand"

export type Path =
	"/" | "/capture" | "/transform" | "/filter" | "/crop" | "/reorder" | "/export"

/**
 * The screen being shown. There is no history: each screen decides where its
 * back button leads (see `useBack`).
 */
export const usePath = create<Path>()(() => "/")

/** Shows a screen; callable from stores as well as components. */
export const navigate = (to: Path) => usePath.setState(to)
