import { create } from "zustand"

import { images } from "@/lib/native"
import { navigate } from "@/lib/navigation"
import { useScanSession } from "@/lib/store/scan-session"

/**
 * Flattens the incoming pages one at a time: each step moves on once both
 * its animation has played and its full render has landed.
 */
interface TransformState {
	/** Index into the session's `incoming` pages. */
	step: number
	/** The last step whose animation finished. */
	animated: number
	/** The last step whose render landed. */
	rendered: number
	/** False once finished or left, so late replies do nothing. */
	active: boolean

	start: () => void
	reset: () => void
	animationFinished: () => void
	/** Goes on to the filter screen; leaving early is safe, it renders anything missing. */
	finish: () => void
}

const initial = { step: 0, animated: -1, rendered: -1, active: false }

export const useTransformStore = create<TransformState>()((set, get) => {
	const advance = () => {
		const { step, animated, rendered, active } = get()
		if (!active || animated !== step || rendered !== step) return
		if (step + 1 < useScanSession.getState().incoming.length) {
			set({ step: step + 1 })
			renderStep(step + 1)
		} else get().finish()
	}

	// The full render runs while the animation plays.
	const renderStep = (step: number) => {
		const { pages, incoming } = useScanSession.getState()
		const page = pages[incoming[step] ?? -1]
		if (!page) return
		const done = () => {
			if (!get().active) return
			set({ rendered: step })
			advance()
		}
		images.render(page).then(done, (error) => {
			console.error(error)
			done()
		})
	}

	return {
		...initial,

		start: () => {
			set({ ...initial, active: true })
			renderStep(0)
		},
		reset: () => set(initial),
		animationFinished: () => {
			set({ animated: get().step })
			advance()
		},
		finish: () => {
			set({ active: false })
			const session = useScanSession.getState()
			session.setIndex(session.incoming[0] ?? 0)
			// Cleared after navigating, so the flattened page stays on screen until then.
			navigate(session.pages.length > 0 ? "/filter" : "/").then(
				session.clearIncoming
			)
		}
	}
})
