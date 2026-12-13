import type { BaseEvent, StandardProps } from "@lynx-js/types"

import type translation from "./locales/en.json"

/** Modules implemented in `android/app/src/main/java/dev/islamzaoui/nyxscanner/modules`. */
interface NyxNativeModules {
	NyxDocs: {
		list(callback: (reply: string) => void): void
		get(id: string, callback: (reply: string) => void): void
		save(doc: string, callback: (reply: string) => void): void
		rename(id: string, name: string, callback: (reply: string) => void): void
		remove(id: string, callback: (reply: string) => void): void
		exit(): void
	}
	NyxImage: {
		render(
			page: string,
			maxSide: number,
			callback: (reply: string) => void
		): void
		prerender(page: string, maxSide: number): void
		importImages(callback: (reply: string) => void): void
	}
	NyxExport: {
		toGallery(
			name: string,
			pages: string,
			callback: (reply: string) => void
		): void
		toPdf(name: string, pages: string, callback: (reply: string) => void): void
		share(name: string, pages: string, callback: (reply: string) => void): void
		shareDocs(
			ids: string,
			title: string,
			callback: (reply: string) => void
		): void
	}
	NyxSystem: {
		openUrl(url: string): void
		setTheme(theme: "dark" | "light"): void
		setLanguage(setting: string): void
	}
}

declare global {
	let NativeModules: NyxNativeModules
}

declare module "@lynx-js/types" {
	interface GlobalProps {
		/** The saved theme, set by `MainActivity` before the first render. */
		theme?: "dark" | "light"
		/** The device locale as a BCP 47 tag, such as `fr-FR`. */
		locale?: string
		/** The saved language choice: a language code, or "system". */
		language?: string
	}

	interface IntrinsicElements {
		"nyx-camera": StandardProps & {
			flash?: "off" | "auto" | "on" | "torch"
			binddetect?: (event: BaseEvent<"detect", { found: boolean }>) => void
			binderror?: (event: BaseEvent<"error", { message: string }>) => void
		}
		"nyx-crop": StandardProps & { src: string; quad: string }
		"nyx-zoom": StandardProps & { src: string }
		"nyx-warp": StandardProps & {
			src: string
			quad: string
			bindfinish?: () => void
		}
	}
}

// Typed translation keys: English is the source locale.
declare module "i18next" {
	interface CustomTypeOptions {
		keySeparator: false
		nsSeparator: false
		resources: { translation: typeof translation }
	}
}
