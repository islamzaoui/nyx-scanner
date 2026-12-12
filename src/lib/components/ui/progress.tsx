/** `value` runs from 0 to 1. */
export function Progress({ value }: { value: number }) {
	return (
		<view className="progress">
			<view
				className="progress__bar"
				style={{
					width: `${Math.round(Math.min(Math.max(value, 0), 1) * 100)}%`
				}}
			/>
		</view>
	)
}
