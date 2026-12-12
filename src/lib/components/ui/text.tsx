import type { ReactNode } from "@lynx-js/react"

interface TextProps {
	className?: string
	maxLines?: number
	children?: ReactNode
}

export function Text({ className, maxLines, children }: TextProps) {
	return (
		<text
			{...(className ? { className } : {})}
			{...(maxLines ? { "text-maxline": `${maxLines}` } : {})}
		>
			{children}
		</text>
	)
}
