import { create } from "zustand"

import { setNativeTheme } from "@/lib/native"

export type ThemeName = "dark" | "light"

// Mirror the tokens in src/styles/app.css, for props that take a colour
// string (icons) and cannot read CSS variables.
export const palettes = {
	dark: {
		onSurface: "#dcdcf7",
		dim: "#8f91b5",
		primary: "#7477f5",
		onPrimary: "#f0f0ff",
		onDanger: "#690005"
	},
	light: {
		onSurface: "#16163a",
		dim: "#5d5f84",
		primary: "#5559d6",
		onPrimary: "#ffffff",
		onDanger: "#ffffff"
	}
} as const

export type Colors = (typeof palettes)[ThemeName]

/** Colours for controls drawn over the camera, which stays dark in both themes. */
export const overlayColors: Colors = palettes.dark

interface ThemeState {
	theme: ThemeName
	toggle: () => void
}

/** Native passes the saved theme in global props, so both threads start on it. */
const initial: ThemeName =
	lynx.__globalProps?.theme === "light" ? "light" : "dark"

export const useTheme = create<ThemeState>()((set, get) => ({
	theme: initial,
	toggle: () => {
		const theme = get().theme === "dark" ? "light" : "dark"
		set({ theme })
		setNativeTheme(theme)
	}
}))

export const useColors = (): Colors =>
	palettes[useTheme((state) => state.theme)]
