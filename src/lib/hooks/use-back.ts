import { useLynxGlobalEventListener } from "@lynx-js/react"

/** Runs `onBack` when the system back button or gesture is used. */
export function useBack(onBack: () => void) {
	useLynxGlobalEventListener("nyxBack", onBack)
}
