import { Sidebar } from "@/lib/components/ui/sidebar"
import { useHomeStore } from "../store"

export function HomeSidebar() {
	const open = useHomeStore((state) => state.sidebarOpen)
	const closeSidebar = useHomeStore((state) => state.closeSidebar)

	return <Sidebar open={open} onClose={closeSidebar} />
}
