import type { TFunction } from "i18next"

import type { Language } from "@/lib/i18n"

export const REPO_URL = "https://github.com/islamzaoui/nyx-scanner"

/** Lets the reporter pick the bug or suggestion template. */
export const ISSUES_URL = `${REPO_URL}/issues/new/choose`

export const AUTHOR = "Islam Zaoui"
export const AUTHOR_URL = "https://www.islamzaoui.top"

/** Each language's name in the UI language; literal keys, for the extractor. */
export const LANGUAGE_NAMES: Record<Language, (t: TFunction) => string> = {
	en: (t) => t("language.en"),
	ar: (t) => t("language.ar"),
	fr: (t) => t("language.fr")
}
