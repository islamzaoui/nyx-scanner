import type { TFunction } from "i18next"

import type { FilterName } from "@/lib/native"

// Labels are functions of `t`, so each key is a literal the extractor can find.
export const FILTERS: { name: FilterName; label: (t: TFunction) => string }[] =
	[
		{ name: "original", label: (t) => t("filter.original") },
		{ name: "enhance", label: (t) => t("filter.enhance") },
		{ name: "magic", label: (t) => t("filter.magic") },
		{ name: "noshadow", label: (t) => t("filter.noshadow") },
		{ name: "bw", label: (t) => t("filter.bw") },
		{ name: "eco", label: (t) => t("filter.eco") },
		{ name: "gray", label: (t) => t("filter.gray") }
	]
