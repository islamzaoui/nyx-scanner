import { Confirm } from "@/lib/components/confirm"
import { useHomeStore } from "../store"

export function DeletePrompt() {
	const open = useHomeStore((state) => state.deleting !== null)
	const title = useHomeStore((state) => state.deleteTitle)
	const cancelDelete = useHomeStore((state) => state.cancelDelete)
	const confirmDelete = useHomeStore((state) => state.confirmDelete)

	return (
		<Confirm
			show={open}
			title={title}
			action="Delete"
			destructive
			onCancel={cancelDelete}
			onConfirm={confirmDelete}
		/>
	)
}
