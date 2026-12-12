import { useCallback } from "@lynx-js/react"

import arrow from "../lib/assets/arrow.png"
import { Logo } from "../lib/components/logo.js"
import { useFlappy } from "../lib/hooks/use-flappy.js"
import { useLogoStore } from "../lib/hooks/use-logo-store.js"

export function HomeScreen() {
	const [logoY, jump] = useFlappy()
	const variant = useLogoStore((state) => state.variant)
	const toggleVariant = useLogoStore((state) => state.toggleVariant)

	const onLogoTap = useCallback(() => {
		"background only"
		toggleVariant()
	}, [toggleVariant])

	return (
		<view bindtap={jump}>
			<view className="Background" />
			<view className="App">
				<view className="Banner">
					<Logo variant={variant} offsetY={logoY} onTap={onLogoTap} />
					<text className="Title">React</text>
					<text className="Subtitle">on Lynx</text>
				</view>
				<view className="Content">
					<image src={arrow} className="Arrow" />
					<text className="Description">Tap the logo and have fun!</text>
					<text className="Hint">
						Edit
						<text className="Hint-file">
							{" src/screens/home-screen.tsx "}
						</text>
						to see updates!
					</text>
				</view>
				<view className="Spacer" />
			</view>
		</view>
	)
}
