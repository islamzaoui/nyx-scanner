import { Icon } from "@/lib/components/icon"
import { Tool } from "@/lib/components/tool"
import { Button } from "@/lib/components/ui/button"
import { Bar } from "@/lib/components/ui/screen"
import { Spinner } from "@/lib/components/ui/spinner"
import { Text } from "@/lib/components/ui/text"
import { useT } from "@/lib/i18n"
import { useScanSession } from "@/lib/store/scan-session"
import { useColors } from "@/lib/theme"
import { useFilterStore } from "../store"

/** Back, the document name (tap to rename) and Save. */
export function FilterBar() {
	const t = useT()
	const colors = useColors()
	const name = useScanSession((state) => state.name)
	const saving = useFilterStore((state) => state.saving)
	const leave = useFilterStore((state) => state.leave)
	const openRename = useFilterStore((state) => state.openRename)
	const save = useFilterStore((state) => state.save)

	return (
		<Bar>
			<Tool icon="back" name={t("common.back")} onClick={leave} />
			<view className="appbar__title" bindtap={openRename}>
				<Text maxLines={1}>{name}</Text>
				<view className="appbar__edit">
					<Icon name="edit" size={16} color={colors.dim} />
				</view>
			</view>
			<Button
				className="btn--small"
				disabled={saving}
				label={t("common.save")}
				onClick={save}
			>
				{saving ? <Spinner size="small" /> : <Text>{t("common.save")}</Text>}
			</Button>
		</Bar>
	)
}
