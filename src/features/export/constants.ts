import type { IconName } from "@/lib/components/icon"
import type { ExportKind } from "@/lib/native"

export interface ExportAction {
	kind: ExportKind
	label: string
	hint: string
	icon: IconName
	/** The status shown once done, given the folder native saved to. */
	done: (folder: string) => string
}

export const SHARE: ExportAction = {
	kind: "share",
	label: "Share as PDF",
	hint: "Send to another app",
	icon: "share",
	done: () => ""
}

export const SAVE_ACTIONS: ExportAction[] = [
	{
		kind: "toPdf",
		label: "Export as PDF",
		hint: "One file with every page",
		icon: "pdf",
		done: (folder) => `PDF saved to ${folder}`
	},
	{
		kind: "toGallery",
		label: "Export as Image",
		hint: "One picture per page",
		icon: "gallery",
		done: (folder) => `Saved to ${folder}`
	}
]
