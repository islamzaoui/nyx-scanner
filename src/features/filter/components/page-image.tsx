import { memo, useState } from "@lynx-js/react"

import { FadeImage } from "@/lib/components/ui/fade-image"
import { Spinner } from "@/lib/components/ui/spinner"
import { Text } from "@/lib/components/ui/text"
import { type Size, Turnable } from "@/lib/components/ui/turnable"
import { useT } from "@/lib/i18n"
import { fileUri } from "@/lib/native"

interface PageImageProps {
	src?: string
	rotation: number
	loading: boolean
}

/**
 * One page of the pager. Memoized on its props so that unrelated state
 * changes (rename sheet, compare, pager index during a swipe) never
 * re-create image elements for pages that have not changed.
 */
export const PageImage = memo(function PageImage({
	src,
	rotation,
	loading
}: PageImageProps) {
	const t = useT()
	const [size, setSize] = useState<Size>()
	return (
		<view className="page center">
			{src ? (
				<Turnable rotation={rotation} image={size}>
					<FadeImage src={fileUri(src)} onSize={setSize} />
				</Turnable>
			) : loading ? (
				<view className="center fade-in">
					<Spinner />
					<Text className="loading-note dim">{t("common.processing")}</Text>
				</view>
			) : null}
		</view>
	)
})
