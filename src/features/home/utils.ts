import type { DocSummary } from "@/lib/native"

/** Documents matching the search query by name; an empty query keeps them all. */
export function filterFiles(
	files: readonly DocSummary[],
	query: string
): DocSummary[] {
	const needle = query.trim().toLowerCase()
	if (!needle) return [...files]
	return files.filter((file) => file.name.toLowerCase().includes(needle))
}

/** Reinserts an optimistically removed document at its old index. */
export function restoreFile(
	all: DocSummary[],
	file: DocSummary,
	at: number
): DocSummary[] {
	if (all.some((item) => item.id === file.id)) return all
	const next = [...all]
	next.splice(Math.max(0, Math.min(at, next.length)), 0, file)
	return next
}

/** "12/13/2026 · 3 pages" */
export function describeFile(file: DocSummary) {
	const date = new Date(file.updatedAt).toLocaleDateString()
	return `${date} · ${file.pageCount} ${file.pageCount === 1 ? "page" : "pages"}`
}
