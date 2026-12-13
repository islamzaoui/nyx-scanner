import type { TFunction } from "i18next"

import type { IconName } from "@/lib/components/icon"
import type { ExportKind } from "@/lib/native"

// Texts are functions of `t`, so each key is a literal the extractor can find.
export interface ExportAction {
	kind: ExportKind
	label: (t: TFunction) => string
	hint: (t: TFunction) => string
	icon: IconName
	/** The status shown once done, given the folder native saved to. */
	done: (t: TFunction, folder: string) => string
}

export const SHARE: ExportAction = {
	kind: "share",
	label: (t) => t("export.shareAsPdf"),
	hint: (t) => t("export.shareHint"),
	icon: "share",
	done: () => ""
}

export const SAVE_ACTIONS: ExportAction[] = [
	{
		kind: "toPdf",
		label: (t) => t("export.pdf"),
		hint: (t) => t("export.pdfHint"),
		icon: "pdf",
		done: (t, folder) => t("export.pdfDone", { folder })
	},
	{
		kind: "toGallery",
		label: (t) => t("export.image"),
		hint: (t) => t("export.imageHint"),
		icon: "gallery",
		done: (t, folder) => t("export.imageDone", { folder })
	}
]
