import { useEffect, useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"

import { useBack } from "../lib/hooks/use-back.js"
import { images } from "../lib/native/index.js"
import { useScanSession } from "../lib/store/scan-session.js"

export function TransformScreen() {
	const navigate = useNavigate()
	const pages = useScanSession((state) => state.pages)
	const incoming = useScanSession((state) => state.incoming)
	const [step, setStep] = useState(0)
	const [animated, setAnimated] = useState(-1)
	const [rendered, setRendered] = useState(-1)
	const page = pages[incoming[step] ?? -1]

	// Leaving early is safe: the filter screen renders anything still missing.
	const finish = () => {
		"background only"
		const session = useScanSession.getState()
		session.setIndex(session.incoming[0] ?? 0)
		// Cleared after navigating, so the flattened page stays on screen until then.
		navigate({ to: session.pages.length > 0 ? "/filter" : "/" }).then(
			session.clearIncoming
		)
	}
	useBack(finish)

	// The full render runs while the animation plays.
	useEffect(() => {
		if (!page) return
		images.render(page).then(
			() => setRendered(step),
			(error) => {
				console.error(error)
				setRendered(step)
			}
		)
	}, [step])

	useEffect(() => {
		if (animated !== step || rendered !== step) return
		if (step + 1 < incoming.length) setStep(step + 1)
		else finish()
	}, [animated, rendered])

	return (
		<view className="screen">
			<view className="viewfinder">
				{page ? (
					<nyx-warp
						key={page.id}
						className="fill"
						src={page.original}
						quad={page.quad.join()}
						bindfinish={() => setAnimated(step)}
					/>
				) : null}
			</view>
			<view className="status">
				<text className="muted">
					{incoming.length > 1
						? `Flattening ${step + 1} / ${incoming.length}`
						: "Flattening…"}
				</text>
			</view>
		</view>
	)
}
