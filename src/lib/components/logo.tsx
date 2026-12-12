import lynxLogo from "../../lib/assets/lynx-logo.png"
import reactLynxLogo from "../../lib/assets/react-logo.png"
import type { LogoVariant } from "../hooks/use-logo-store.js"

interface LogoProps {
	variant: LogoVariant
	offsetY: number
	onTap: () => void
}

export function Logo({ variant, offsetY, onTap }: LogoProps) {
	return (
		<view
			className="Logo"
			style={{ transform: `translateY(${offsetY}px)` }}
			bindtap={onTap}
		>
			{variant === "react" ? (
				<image src={reactLynxLogo} className="Logo--react" />
			) : (
				<image src={lynxLogo} className="Logo--lynx" />
			)}
		</view>
	)
}
