import type { TFunction } from "i18next"

import { formatDate, type Language } from "@/lib/i18n"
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

/**
 * The listed documents, as the objects already held for those that did not
 * change, so their memoized rows skip the render. Every save sets `updatedAt`.
 */
export function reuseFiles(
	held: readonly DocSummary[] | null,
	listed: DocSummary[]
): DocSummary[] {
	const byId = new Map(held?.map((file) => [file.id, file]))
	return listed.map((file) => {
		const old = byId.get(file.id)
		return old?.updatedAt === file.updatedAt && old.thumbnail === file.thumbnail
			? old
			: file
	})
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

/** "12/13/2026 · 3 pages", in `language`, which `t` is bound to. */
export function describeFile(
	file: DocSummary,
	t: TFunction,
	language: Language
) {
	return t("home.fileMeta", {
		date: formatDate(new Date(file.updatedAt), language),
		pages: t("common.pages", { count: file.pageCount })
	})
}
