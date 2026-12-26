import { useEffect } from "@lynx-js/react"
import { DeletePrompt } from "@/features/home/components/delete-prompt"
import { FileList } from "@/features/home/components/file-list"
import { HomeBar } from "@/features/home/components/home-bar"
import { HomeSidebar } from "@/features/home/components/home-sidebar"
import { LanguageSheet } from "@/features/home/components/language-sheet"
import { ScanButton } from "@/features/home/components/scan-button"
import { SelectionActions } from "@/features/home/components/selection-actions"
import { SelectionBar } from "@/features/home/components/selection-bar"
import { useHomeStore, useSelecting } from "@/features/home/store"
import { Screen } from "@/lib/components/ui/screen"
import { useBack } from "@/lib/hooks/use-back"
import { useResetOnLeave } from "@/lib/hooks/use-reset-on-leave"

// Actions never change. Read outside the component: React Compiler skips
// components that touch a store hook without calling it.
const { load, back, reset } = useHomeStore.getState()

export function HomeScreen() {
	const selecting = useSelecting()
	useBack(back)
	useResetOnLeave(reset)
	useEffect(load, [])

	return (
		<Screen depth={0}>
			<FileList />
			<HomeBar />
			{selecting ? <SelectionBar /> : null}
			{selecting ? <SelectionActions /> : <ScanButton />}
			<DeletePrompt />
			<HomeSidebar />
			{/* After the sidebar, so it opens over it. */}
			<LanguageSheet />
		</Screen>
	)
}
