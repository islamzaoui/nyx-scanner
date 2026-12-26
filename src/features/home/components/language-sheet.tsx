import { Sheet, SheetItem } from "@/lib/components/ui/sheet"
import {
	ENDONYMS,
	LANGUAGES,
	type LanguageSetting,
	systemLanguage,
	useLocale,
	useT
} from "@/lib/i18n"
import { LANGUAGE_NAMES } from "../constants"
import { useHomeStore } from "../store"

const SETTINGS: LanguageSetting[] = ["system", ...LANGUAGES]

/** Picks the UI language; each one is labelled in itself, so it can be found from any other. */
export function LanguageSheet() {
	const t = useT()
	const open = useHomeStore((state) => state.languageOpen)
	const closeLanguage = useHomeStore((state) => state.closeLanguage)

	return (
		<Sheet open={open} title={t("side.language")} onClose={closeLanguage}>
			<LanguageOptions />
		</Sheet>
	)
}

/** Its own component, so it renders only while the sheet is shown. */
function LanguageOptions() {
	const t = useT()
	const pickLanguage = useHomeStore((state) => state.pickLanguage)
	const current = useLocale((state) => state.setting)

	return (
		<>
			{SETTINGS.map((setting) => {
				if (setting === "system") {
					return (
						<SheetItem
							key={setting}
							icon="globe"
							label={t("language.system")}
							hint={t("language.systemHint", {
								language: ENDONYMS[systemLanguage]
							})}
							selected={current === setting}
							onClick={() => pickLanguage(setting)}
						/>
					)
				}
				const name = LANGUAGE_NAMES[setting](t)
				return (
					<SheetItem
						key={setting}
						icon="globe"
						label={ENDONYMS[setting]}
						// No hint when the UI already names it the same way.
						{...(name === ENDONYMS[setting] ? {} : { hint: name })}
						selected={current === setting}
						onClick={() => pickLanguage(setting)}
					/>
				)
			})}
		</>
	)
}
