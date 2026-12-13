import i18next, { type i18n as I18n, type TFunction } from "i18next"
import { create } from "zustand"

import { setNativeLanguage } from "@/lib/native"
import "@/lib/plural-rules"
import ar from "@/locales/ar.json"
import en from "@/locales/en.json"
import fr from "@/locales/fr.json"

export const LANGUAGES = ["en", "ar", "fr"] as const

export type Language = (typeof LANGUAGES)[number]

/** What the user picked: a language, or whatever the device uses. */
export type LanguageSetting = Language | "system"

export type Direction = "ltr" | "rtl"

/** Each language's name in itself, so it can be found from any UI language. */
export const ENDONYMS: Record<Language, string> = {
	en: "English",
	ar: "العربية",
	fr: "Français"
}

const isLanguage = (value: unknown): value is Language =>
	LANGUAGES.includes(value as Language)

/** The supported language for a BCP 47 tag such as `fr-DZ`; English otherwise. */
export function matchLanguage(tag: string | undefined): Language {
	const base = tag?.split(/[-_]/)[0]?.toLowerCase()
	return isLanguage(base) ? base : "en"
}

/** Native passes the device locale and the saved choice in global props, so both threads start on them. */
const props = lynx.__globalProps
export const systemLanguage = matchLanguage(props?.locale)
const initialSetting: LanguageSetting = isLanguage(props?.language)
	? props.language
	: "system"

const resolve = (setting: LanguageSetting): Language =>
	setting === "system" ? systemLanguage : setting

type SourceKey = keyof typeof en
type BaseOf<Key> = Key extends `${infer Base}_other` ? Base : never
type PluralKey = BaseOf<SourceKey>
/** Every English key, with the plural forms `Form` for those that count. */
type Translation<Form extends string> = Record<
	| Exclude<SourceKey, `${PluralKey}_${"one" | "other"}`>
	| `${PluralKey}_${Form}`,
	string
>

export const i18n: I18n = i18next.createInstance()

i18n.init({
	lng: resolve(initialSetting),
	fallbackLng: "en",
	supportedLngs: LANGUAGES,
	resources: {
		en: { translation: en },
		// `satisfies` fails the type check, and so the build, on a missing translation.
		ar: {
			translation: ar satisfies Translation<
				"zero" | "one" | "two" | "few" | "many" | "other"
			>
		},
		fr: { translation: fr satisfies Translation<"one" | "many" | "other"> }
	},
	// Keys are flat: "home.scan" is a name, not a path.
	keySeparator: false,
	nsSeparator: false,
	// Lynx renders text, not HTML.
	interpolation: { escapeValue: false },
	// Resources are bundled, so the first screen renders translated.
	initAsync: false
})

const fixed = (language: Language) => i18n.getFixedT(language)

interface LocaleState {
	setting: LanguageSetting
	language: Language
	dir: Direction
	/** Bound to `language`, so it changes identity (and re-renders) when it does. */
	t: TFunction
	setLanguage: (setting: LanguageSetting) => void
}

const initialLanguage = resolve(initialSetting)

export const useLocale = create<LocaleState>()((set) => ({
	setting: initialSetting,
	language: initialLanguage,
	dir: i18n.dir(initialLanguage),
	t: fixed(initialLanguage),
	setLanguage: (setting) => {
		const language = resolve(setting)
		// Synchronous: every language is already loaded.
		i18n.changeLanguage(language)
		set({ setting, language, dir: i18n.dir(language), t: fixed(language) })
		setNativeLanguage(setting)
	}
}))

/** The translate function for the current language, for components. */
export const useT = () => useLocale((state) => state.t)

/** "3/7/2026", "07/03/2026": the short date of `language`, from its own pattern as Lynx has no `Intl`. */
export function formatDate(
	date: Date,
	language: Language = i18n.language as Language
) {
	const day = date.getDate()
	const month = date.getMonth() + 1
	return i18n.getFixedT(language)("common.date", {
		d: day,
		dd: String(day).padStart(2, "0"),
		m: month,
		mm: String(month).padStart(2, "0"),
		y: date.getFullYear()
	})
}
