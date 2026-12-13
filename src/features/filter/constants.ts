import type { FilterName } from "@/lib/native"

export const FILTERS: { name: FilterName; label: string }[] = [
	{ name: "original", label: "Original" },
	{ name: "enhance", label: "Enhanced" },
	{ name: "magic", label: "Vivid" },
	{ name: "noshadow", label: "No Shadows" },
	{ name: "bw", label: "B&W" },
	{ name: "eco", label: "Ink Saver" },
	{ name: "gray", label: "Grayscale" }
]
