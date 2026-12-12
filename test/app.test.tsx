import "@testing-library/jest-dom"
import { fireEvent, render } from "@lynx-js/react/testing-library"
import { expect, test } from "@rstest/core"

import { App } from "../src/app/App"
import { useScanSession } from "../src/lib/store/scan-session"

const reply = (data: unknown) => (done: (reply: string) => void) =>
	done(JSON.stringify({ data }))

Object.assign(globalThis, {
	NativeModules: {
		NyxDocs: { list: reply([]), exit: () => {} }
	}
})

test("starts a scan from the empty home screen", async () => {
	const { findByText } = render(<App />)
	expect(await findByText("No scans yet")).toBeInTheDocument()

	fireEvent.tap(await findByText("Scan"))

	expect(await findByText("Batch")).toBeInTheDocument()
})

test("a retaken page replaces the old one instead of adding to it", () => {
	const page = (id: string) => ({
		id,
		original: id,
		quad: [0, 0, 1, 0, 1, 1, 0, 1],
		filter: "magic" as const,
		rotation: 0
	})
	useScanSession.getState().start()
	useScanSession.getState().addPages([page("a"), page("b")])
	useScanSession.getState().clearIncoming()
	useScanSession.getState().retake(0)
	useScanSession.getState().addPages([page("c")])

	const { pages, incoming } = useScanSession.getState()
	expect(pages.map((p) => p.id)).toEqual(["c", "b"])
	expect(incoming).toEqual([0])
})
