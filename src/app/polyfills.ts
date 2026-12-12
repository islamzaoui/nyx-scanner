// Browser globals TanStack Router calls that Lynx's background thread lacks.
const scope = globalThis as unknown as {
	queueMicrotask?: (task: () => void) => void
	scrollTo?: () => void
}

scope.queueMicrotask ??= (task) => {
	Promise.resolve().then(task)
}

// The router resets the window scroll after each navigation; Lynx has no window.
scope.scrollTo ??= () => {}
