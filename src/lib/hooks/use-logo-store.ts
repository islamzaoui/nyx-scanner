import { create } from "zustand"

export type LogoVariant = "lynx" | "react"

interface LogoState {
	variant: LogoVariant
	toggleVariant: () => void
}

/** Global UI state for the logo shown on the home screen. */
export const useLogoStore = create<LogoState>()((set) => ({
	variant: "lynx",
	toggleVariant: () => {
		set((state) => ({
			variant: state.variant === "lynx" ? "react" : "lynx"
		}))
	}
}))
