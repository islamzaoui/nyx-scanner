import { Button } from "@lynx-js/lynx-ui"
import { useNavigate } from "@tanstack/react-router"

import { Tool } from "../lib/components/tool.js"
import { useBack } from "../lib/hooks/use-back.js"
import { invokeElement } from "../lib/native/index.js"
import { useScanSession } from "../lib/store/scan-session.js"

export function CropScreen() {
	const navigate = useNavigate()
	const index = useScanSession((state) => state.index)
	const page = useScanSession((state) => state.pages[state.index])

	const close = () => {
		"background only"
		navigate({ to: "/filter" })
	}
	useBack(close)

	const apply = () => {
		"background only"
		invokeElement<{ quad: string }>("crop", "getQuad").then((result) => {
			const quad = result.quad.split(",").map(Number)
			if (quad.join() !== page?.quad.join()) {
				useScanSession.getState().updatePage(index, { quad })
			}
			close()
		}, console.error)
	}

	return (
		<view className="screen">
			<view className="bar">
				<Tool icon="back" onClick={close} />
				<text className="bar-title">Crop</text>
				<Button
					className="text-button"
					onClick={() => {
						invokeElement("crop", "selectAll").catch(console.error)
					}}
				>
					<text className="text-button-label">All</text>
				</Button>
			</view>
			<view className="viewfinder">
				{page ? (
					<nyx-crop
						id="crop"
						className="fill"
						src={page.original}
						quad={page.quad.join()}
					/>
				) : null}
			</view>
			<view className="toolbar toolbar-end">
				<Button
					className="confirm"
					onClick={apply}
					buttonProps={{
						"accessibility-element": true,
						"accessibility-label": "Apply crop"
					}}
				>
					<text className="confirm-text">Apply</text>
				</Button>
			</view>
		</view>
	)
}
