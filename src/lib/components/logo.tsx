import { useTheme } from "@/lib/theme"

// The Nyx mark (assets/logo-mark.svg): a page stack crossed by a scan line.
const DARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="56 58 400 400" width="400" height="400"><defs><linearGradient id="nyx-front" x1="160" y1="104" x2="372" y2="268" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#A9A6FF"/><stop offset="0.45" stop-color="#7477F5"/><stop offset="1" stop-color="#7477F5"/></linearGradient></defs><path d="M190 104H342Q372 104 372 134V362Q372 392 342 392H190Q160 392 160 362V134Q160 104 190 104Z" fill="#33368F" transform="rotate(-16 266 288) translate(-14 10)"/><path d="M190 104H342Q372 104 372 134V362Q372 392 342 392H190Q160 392 160 362V134Q160 104 190 104Z" fill="#4A4EB8" transform="rotate(-8 266 288) translate(-6 4)"/><path d="M160 268H372V362Q372 392 342 392H190Q160 392 160 362Z" fill="#5559D6"/><path d="M190 104H308L372 168V268H160V134Q160 104 190 104Z" fill="url(#nyx-front)"/><path d="M308 104V150Q308 168 326 168H372Z" fill="#E4E2FF"/><path d="M202 180H278A8 8 0 0 1 278 196H202A8 8 0 0 1 202 180Z" fill="#F0F0FF"/><path d="M202 220H330A8 8 0 0 1 330 236H202A8 8 0 0 1 202 220Z" fill="#F0F0FF"/><path d="M202 304H330A8 8 0 0 1 330 320H202A8 8 0 0 1 202 304Z" fill="#6E72EC"/><path d="M202 344H286A8 8 0 0 1 286 360H202A8 8 0 0 1 202 344Z" fill="#6E72EC"/><path d="M130 256H402A12 12 0 0 1 402 280H130A12 12 0 0 1 130 256Z" fill="#F0F0FF"/></svg>`

const SCAN_LINE =
	'd="M130 256H402A12 12 0 0 1 402 280H130A12 12 0 0 1 130 256Z" fill="#F0F0FF"'

// On a light background the pale scan line vanishes outside the page, so
// it takes the deepest indigo of the stack instead.
const LIGHT = DARK.replace(SCAN_LINE, SCAN_LINE.replace("#F0F0FF", "#33368F"))

interface LogoProps {
	size?: number
}

export function Logo({ size = 40 }: LogoProps) {
	const light = useTheme((state) => state.theme === "light")
	return (
		<svg
			content={light ? LIGHT : DARK}
			style={{ width: `${size}px`, height: `${size}px` }}
		/>
	)
}
