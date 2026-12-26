import { useLocale } from "@/lib/i18n"
import { palettes, useTheme } from "@/lib/theme"

const PATHS = {
	add: '<path d="M12 5v14M5 12h14"/>',
	back: '<path d="M20 12H4M11 5l-7 7 7 7"/>',
	camera:
		'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
	check: '<path d="M4 12.5l5 5L20 6.5"/>',
	close: '<path d="M5 5l14 14M19 5L5 19"/>',
	code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
	compare: '<path d="M12 3v18M9 6H4v12h5M15 6h5v12h-5"/>',
	crop: '<path d="M6 2v16h16M2 6h16v16"/>',
	download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
	drag: '<path d="M4 9h16M4 15h16"/>',
	external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
	edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
	feedback: '<path d="M4 4h16v12H9l-5 4zM12 7.5v3.5M12 13.5v.01"/>',
	flash: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
	flashAuto:
		'<path d="M11 2L4.5 11H9l-1 7 6.5-9H10z"/><path d="M14.5 22l2.8-8 2.7 8M15.8 18.5h2.9"/>',
	flashOff: '<path d="M13 2L5 14h6l-1 8 8-12h-6zM3 3l18 18"/>',
	gallery:
		'<path d="M3 4h18v16H3zM3 17l5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="9" r="1.5"/>',
	left: '<path d="M15 5l-7 7 7 7"/>',
	globe:
		'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>',
	menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
	moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
	pdf: '<path d="M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8"/>',
	reorder:
		'<path d="M8 4v16M4.5 7.5L8 4l3.5 3.5M16 20V4M12.5 16.5L16 20l3.5-3.5"/>',
	right: '<path d="M9 5l7 7-7 7"/>',
	rotate: '<path d="M4 4v6h6M4.5 10a8 8 0 1 1-.5 5"/>',
	search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>',
	share:
		'<path d="M8.5 10.5l7-4M8.5 13.5l7 4"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/>',
	sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
	torch: '<path d="M8 3h8l1 5H7zM9.5 8h5l.7 13H8.8z"/>',
	trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>'
}

export type IconName = keyof typeof PATHS

/** Icons that point the way the UI reads, so right-to-left layouts flip them. */
const DIRECTIONAL: ReadonlySet<IconName> = new Set(["back"])

interface IconProps {
	name: IconName
	size?: number
	color?: string
}

export function Icon({ name, size = 24, color }: IconProps) {
	// Each selector yields a constant when the icon does not depend on the
	// theme or direction, so changing them skips it.
	const stroke = useTheme((state) => color ?? palettes[state.theme].onSurface)
	const directional = DIRECTIONAL.has(name)
	const flipped = useLocale((state) => directional && state.dir === "rtl")
	const content = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`
	return (
		<svg
			content={content}
			style={{
				width: `${size}px`,
				height: `${size}px`,
				// Set both ways, so switching back to left-to-right unflips it.
				...(directional ? { transform: flipped ? "scaleX(-1)" : "none" } : {})
			}}
		/>
	)
}
