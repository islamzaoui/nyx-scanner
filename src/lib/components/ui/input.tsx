import { Input as LynxInput } from "@lynx-js/lynx-ui"

import { clsx } from "clsx"

interface InputProps {
	className?: string
	defaultValue?: string
	onInput: (value: string) => void
	onSubmit: () => void
}

export function Input({
	className,
	defaultValue = "",
	onInput,
	onSubmit
}: InputProps) {
	return (
		<LynxInput
			className={clsx("field", className)}
			defaultValue={defaultValue}
			confirmType="done"
			onInput={onInput}
			onConfirm={onSubmit}
		/>
	)
}
