import { clsx } from "clsx"

import { Icon } from "@/lib/components/icon"
import { Text } from "@/lib/components/ui/text"
import { useLocale, useT } from "@/lib/i18n"
import { type DocSummary, fileUri } from "@/lib/native"
import { useColors } from "@/lib/theme"
import { describeFile } from "../utils"

interface FileRowProps {
	file: DocSummary
	selecting: boolean
	checked: boolean
}

export function FileRow({ file, selecting, checked }: FileRowProps) {
	const t = useT()
	const language = useLocale((state) => state.language)
	const colors = useColors()
	return (
		<view className={clsx("row", checked && "row--selected")}>
			<image
				className="row__thumb"
				mode="aspectFill"
				src={fileUri(file.thumbnail)}
			/>
			<view className="row__body">
				<Text className="row__title" maxLines={1}>
					{file.name}
				</Text>
				<Text className="supporting">{describeFile(file, t, language)}</Text>
			</view>
			{selecting ? (
				<view
					className={clsx("row__check center", checked && "row__check--on")}
				>
					{checked ? (
						<Icon name="check" size={16} color={colors.onPrimary} />
					) : null}
				</view>
			) : null}
		</view>
	)
}
