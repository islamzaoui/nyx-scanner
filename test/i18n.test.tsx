import "@testing-library/jest-dom"
import { act, fireEvent, render, waitFor } from "@lynx-js/react/testing-library"
import { expect, test } from "@rstest/core"

import { App } from "../src/app"
import { describeFile } from "../src/features/home/utils"
import {
	formatDate,
	i18n,
	LANGUAGES,
	matchLanguage,
	useLocale
} from "../src/lib/i18n"
import type { DocSummary } from "../src/lib/native"
import { PluralRules } from "../src/lib/plural-rules"

/** Language settings native was asked to save, in order. */
const savedLanguages: string[] = []

Object.assign(globalThis, {
	NativeModules: {
		NyxDocs: {
			list: (done: (reply: string) => void) =>
				done(JSON.stringify({ data: [] })),
			exit: () => {}
		},
		NyxImage: {},
		NyxSystem: {
			openUrl: () => {},
			setTheme: () => {},
			setLanguage: (setting: string) => savedLanguages.push(setting)
		}
	}
})

// Tests have a real `Intl`, so compare the one Lynx gets against it.
test("the bundled plural rules agree with the standard ones", () => {
	for (const language of LANGUAGES) {
		const bundled = new PluralRules(language)
		const standard = new Intl.PluralRules(language)
		expect([...bundled.resolvedOptions().pluralCategories].sort()).toEqual(
			[...standard.resolvedOptions().pluralCategories].sort()
		)
		for (let count = 0; count <= 200; count++) {
			expect(bundled.select(count)).toBe(standard.select(count))
		}
	}
})

test("plurals follow each language's rules", () => {
	const ar = i18n.getFixedT("ar")
	expect(ar("common.pages", { count: 1 })).toBe("صفحة واحدة")
	expect(ar("common.pages", { count: 2 })).toBe("صفحتان")
	expect(ar("common.pages", { count: 3 })).toBe("3 صفحات")
	expect(ar("common.pages", { count: 11 })).toBe("11 صفحة")
	expect(ar("common.pages", { count: 100 })).toBe("100 صفحة")

	const fr = i18n.getFixedT("fr")
	expect(fr("home.selected", { count: 1 })).toBe("1 sélectionné")
	expect(fr("home.selected", { count: 4 })).toBe("4 sélectionnés")

	const en = i18n.getFixedT("en")
	expect(en("home.deleteMany", { count: 1 })).toBe("Delete 1 document?")
	expect(en("home.deleteMany", { count: 2 })).toBe("Delete 2 documents?")

	// The share sheet title native is handed, words and all.
	expect(ar("home.documents", { count: 2 })).toBe("مستندان")
	expect(ar("home.documents", { count: 5 })).toBe("5 مستندات")
	expect(fr("home.documents", { count: 3 })).toBe("3 documents")
	expect(en("home.documents", { count: 1 })).toBe("1 document")
})

test("a device locale picks its language, or English", () => {
	expect(matchLanguage("fr-DZ")).toBe("fr")
	expect(matchLanguage("ar_DZ")).toBe("ar")
	expect(matchLanguage("AR")).toBe("ar")
	expect(matchLanguage("de-DE")).toBe("en")
	expect(matchLanguage(undefined)).toBe("en")
})

test("dates and file details follow the language", () => {
	const date = new Date(2026, 2, 7)
	// Arabic separates the parts with right-to-left marks; digits stay Latin.
	const rlm = "\u200f"
	expect(formatDate(date, "en")).toBe("3/7/2026")
	expect(formatDate(date, "fr")).toBe("07/03/2026")
	expect(formatDate(date, "ar")).toBe(`7${rlm}/3${rlm}/2026`)

	const file: DocSummary = {
		id: "doc",
		name: "Doc",
		updatedAt: date.getTime(),
		pageCount: 2,
		thumbnail: "",
		firstPage: null
	}
	expect(describeFile(file, i18n.getFixedT("fr"), "fr")).toBe(
		"07/03/2026 · 2 pages"
	)
	expect(describeFile(file, i18n.getFixedT("ar"), "ar")).toBe(
		`7${rlm}/3${rlm}/2026 · صفحتان`
	)
})

test("picking Arabic translates the app, lays it out right to left and is saved", async () => {
	const { container, findByText, unmount } = render(<App />)
	await findByText("No scans yet")
	expect(container.querySelector(".dir-ltr")).not.toBeNull()

	const tap = (label: string) => {
		const target = container.querySelector(`[accessibility-label="${label}"]`)
		if (!target) throw new Error(`${label} not found`)
		fireEvent.tap(target)
	}

	tap("Open menu")
	await findByText("Appearance")
	tap("Language, System default")
	await findByText("Follows the device: English")
	tap("العربية")

	await findByText("لا توجد مستندات بعد")
	expect(container.querySelector(".dir-rtl")).not.toBeNull()
	expect(useLocale.getState().language).toBe("ar")
	expect(savedLanguages).toEqual(["ar"])

	// Still the animation it opened with: another one would replay the slide.
	expect(container.querySelector(".drawer-in-ltr")).not.toBeNull()

	// The sidebar stayed open, now in Arabic; back to the device language.
	tap("اللغة، العربية")
	tap("لغة النظام")
	await findByText("No scans yet")
	await waitFor(() =>
		expect(container.querySelector(".dir-ltr")).not.toBeNull()
	)
	expect(savedLanguages).toEqual(["ar", "system"])
	unmount()
})

test("a sidebar opened right to left does not slide again on switching to left to right", async () => {
	useLocale.getState().setLanguage("ar")
	const { container, unmount } = render(<App />)
	const find = (selector: string) => {
		const element = container.querySelector(selector)
		if (!element) throw new Error(`${selector} not found`)
		return element
	}
	fireEvent.tap(find('[accessibility-label="فتح القائمة"]'))
	await waitFor(() => find(".drawer-in-rtl"))
	const screen = find(".screen").className

	act(() => useLocale.getState().setLanguage("en"))
	await waitFor(() => find(".dir-ltr"))
	expect(container.querySelector(".drawer-in-rtl")).not.toBeNull()
	expect(find(".screen").className).toBe(screen)

	// It leaves through the side it is on now.
	fireEvent.tap(find(".drawer-backdrop"))
	await waitFor(() => find(".drawer-out-ltr"))
	unmount()
})
