import { useEffect } from "@lynx-js/react"
import { type RegisteredRouter, useRouter } from "@tanstack/react-router"

import type { FileRouteTypes } from "@/route-tree.generated"

export type Path = FileRouteTypes["to"]

let current: RegisteredRouter | undefined

/**
 * Binds the router being rendered so stores can navigate outside components.
 * Bound from the root route, which also picks up routers created in tests.
 */
export function useBindRouter() {
	const router = useRouter()
	useEffect(() => {
		current = router
	}, [router])
}

export function navigate(to: Path): Promise<void> {
	return current ? current.navigate({ to }) : Promise.resolve()
}
