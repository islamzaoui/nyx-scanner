import getPluralRules from "intl-pluralrules/factory"
import {
	ar as arForms,
	en as enForms,
	fr as frForms
} from "make-plural/pluralCategories"
import { ar, en, fr } from "make-plural/plurals"

const rules = { ar, en, fr }
const forms = { ar: arForms, en: enForms, fr: frForms }
const isSupported = (locale: string): locale is keyof typeof rules =>
	Object.hasOwn(rules, locale)

/** The factory formats a number before choosing its form; our counts are integers. */
class IntegerFormat {
	format = String
	resolvedOptions = () => ({ locale: "en" })
}

/** `Intl.PluralRules` for the app's three languages only. */
export const PluralRules = getPluralRules(
	IntegerFormat as unknown as Intl.NumberFormat,
	(locale) => (isSupported(locale) ? rules[locale] : undefined),
	(locale) => (isSupported(locale) ? [...forms[locale].cardinal] : undefined),
	// Ranges ("1-3 pages") are not used.
	() => () => "other"
) as unknown as typeof Intl.PluralRules

// Lynx has no `Intl`, and i18next needs this part of it to pick plural forms.
if (typeof Intl === "undefined") {
	Object.assign(globalThis, { Intl: { PluralRules } })
}
