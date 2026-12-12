import { useNavigate } from "@tanstack/react-router"

import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { Bar, Screen } from "@/lib/components/ui/screen"
import { Text } from "@/lib/components/ui/text"
import { useBack } from "@/lib/hooks/use-back"
import { images, invokeElement } from "@/lib/native"
import { useScanSession } from "@/lib/store/scan-session"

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
			if (page && quad.join() !== page.quad.join()) {
				const updated = { ...page, quad }
				useScanSession.getState().updatePage(index, { quad })
				// Start the recropped render now, in parallel with the
				// navigation back, so the viewer usually has the new image
				// (native cache) before its first request even goes out. The
				// pager's previous image stays up meanwhile regardless.
				images.render(updated).catch(() => {})
			}
			close()
		}, console.error)
	}

	return (
		<Screen depth={4}>
			<Bar>
				<Tool icon="back" onClick={close} />
				<view className="appbar__title">
					<Text>Crop</Text>
				</view>
			</Bar>
			<view className="stage stage--black">
				{page ? (
					<nyx-crop
						id="crop"
						className="full"
						src={page.original}
						quad={page.quad.join()}
					/>
				) : null}
			</view>
			<view className="actions">
				<Button
					variant="tonal"
					className="btn--grow"
					onClick={() => {
						invokeElement("crop", "selectAll").catch(console.error)
					}}
				>
					<Text>Select all</Text>
				</Button>
				<view className="actions__gap" />
				<Button className="btn--grow" label="Apply crop" onClick={apply}>
					<Text>Apply</Text>
				</Button>
			</view>
		</Screen>
	)
}
