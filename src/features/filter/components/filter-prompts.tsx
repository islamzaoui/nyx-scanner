import { Confirm } from "@/lib/components/confirm"
import { Input } from "@/lib/components/ui/input"
import { useScanSession } from "@/lib/store/scan-session"
import { useFilterStore } from "../store"

/** The delete, discard and rename sheets; at most one is open. */
export function FilterPrompts() {
	const prompt = useFilterStore((state) => state.prompt)
	const lastPage = useScanSession((state) => state.pages.length <= 1)
	const name = useScanSession((state) => state.name)
	const cancelPrompt = useFilterStore((state) => state.cancelPrompt)
	const deletePage = useFilterStore((state) => state.deletePage)
	const discard = useFilterStore((state) => state.discard)
	const rename = useFilterStore((state) => state.rename)
	const setDraft = useFilterStore((state) => state.setDraft)

	return (
		<>
			<Confirm
				show={prompt === "delete"}
				title={
					lastPage ? "Delete the last page and this scan?" : "Delete this page?"
				}
				action="Delete"
				destructive
				onCancel={cancelPrompt}
				onConfirm={deletePage}
			/>
			<Confirm
				show={prompt === "discard"}
				title="Discard unsaved changes?"
				action="Discard"
				destructive
				onCancel={cancelPrompt}
				onConfirm={discard}
			/>
			<Confirm
				show={prompt === "rename"}
				title="Rename"
				action="Save"
				onCancel={cancelPrompt}
				onConfirm={rename}
			>
				<Input defaultValue={name} onInput={setDraft} onSubmit={rename} />
			</Confirm>
		</>
	)
}
