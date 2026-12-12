import {
	Button,
	Input,
	ScrollView,
	Swiper,
	SwiperItem,
	type SwiperRef
} from "@lynx-js/lynx-ui"
import { useEffect, useRef, useState } from "@lynx-js/react"
import { useNavigate } from "@tanstack/react-router"

import { Confirm } from "../lib/components/confirm.js"
import { Icon } from "../lib/components/icon.js"
import { Tool } from "../lib/components/tool.js"
import { useBack } from "../lib/hooks/use-back.js"
import { renderKey, useRenders } from "../lib/hooks/use-renders.js"
import { docs, type FilterName, fileUri, images } from "../lib/native/index.js"
import { useScanSession } from "../lib/store/scan-session.js"

export const FILTERS: { name: FilterName; label: string; swatch: string }[] = [
	{ name: "original", label: "Original", swatch: "swatch-original" },
	{ name: "enhance", label: "Enhance", swatch: "swatch-enhance" },
	{ name: "magic", label: "Magic Pro", swatch: "swatch-magic" },
	{ name: "noshadow", label: "No Shadow", swatch: "swatch-noshadow" },
	{ name: "bw", label: "B&W", swatch: "swatch-bw" },
	{ name: "eco", label: "Eco", swatch: "swatch-eco" },
	{ name: "gray", label: "Grayscale", swatch: "swatch-gray" }
]

type Prompt = "delete" | "discard" | "rename" | null

export function FilterScreen() {
	const navigate = useNavigate()
	const { pages, index, name, dirty } = useScanSession()
	const page = pages[index]
	const renders = useRenders(pages)
	const [comparing, setComparing] = useState(false)
	const [unfiltered, setUnfiltered] = useState<Record<string, string>>({})
	const [prompt, setPrompt] = useState<Prompt>(null)
	const [draft, setDraft] = useState(name)
	const [saving, setSaving] = useState(false)
	const swiper = useRef<SwiperRef>(null)
	const width = SystemInfo.pixelWidth / SystemInfo.pixelRatio

	const back = () => {
		"background only"
		if (dirty) setPrompt("discard")
		else navigate({ to: "/" })
	}
	useBack(back)

	const base = page ? { ...page, filter: "original" as const } : undefined
	const baseKey = base ? renderKey(base) : ""

	// Render the other filters ahead of time, and the image "Compare" shows.
	useEffect(() => {
		if (!base) return
		images.prerender(base)
		images
			.render(base)
			.then(
				(path) => setUnfiltered((all) => ({ ...all, [baseKey]: path })),
				console.error
			)
	}, [baseKey])

	const capture = (replacing: number | null) => {
		"background only"
		useScanSession.getState().retake(replacing)
		navigate({ to: "/capture" })
	}

	const rotate = () => {
		"background only"
		if (!page) return
		useScanSession
			.getState()
			.updatePage(index, { rotation: (page.rotation + 270) % 360 })
	}

	const remove = () => {
		"background only"
		setPrompt(null)
		useScanSession.getState().removePage(index)
		if (pages.length === 1) navigate({ to: "/" })
	}

	const rename = () => {
		"background only"
		setPrompt(null)
		if (draft.trim()) useScanSession.getState().setName(draft.trim())
	}

	const confirm = () => {
		"background only"
		if (saving) return
		setSaving(true)
		const { docId, createdAt, saved } = useScanSession.getState()
		docs.save({ ...(docId ? { id: docId } : {}), name, createdAt, pages }).then(
			(doc) => {
				saved(doc)
				navigate({ to: "/export" })
			},
			(error) => {
				console.error(error)
				setSaving(false)
			}
		)
	}

	const go = (to: number) => {
		"background only"
		if (to < 0 || to >= pages.length) return
		swiper.current?.swipeTo(to)
		useScanSession.getState().setIndex(to)
	}

	return (
		<view className="screen">
			<view className="bar">
				<Tool icon="back" onClick={back} />
				<view
					className="title"
					bindtap={() => {
						setDraft(name)
						setPrompt("rename")
					}}
				>
					<text className="title-text" text-maxline="1">
						{name}
					</text>
					<Icon name="edit" size={18} />
				</view>
				<Button className="text-button" onClick={() => capture(null)}>
					<text className="text-button-label">Add</text>
				</Button>
			</view>

			<view className="stage">
				<Swiper
					key={pages.length}
					ref={swiper}
					data={pages}
					itemWidth={width}
					containerWidth={width}
					itemHeight="auto"
					initialIndex={index}
					onChange={(current) => useScanSession.getState().setIndex(current)}
					style={{ height: "100%" }}
				>
					{({ item, index: at, realIndex }) => {
						const shown =
							comparing && at === index
								? unfiltered[baseKey]
								: renders[renderKey(item)]
						return (
							<SwiperItem index={at} realIndex={realIndex} key={item.id}>
								<view className="page">
									{shown ? (
										<image
											className="fill"
											mode="aspectFit"
											src={fileUri(shown)}
										/>
									) : (
										<text className="muted">Processing…</text>
									)}
								</view>
							</SwiperItem>
						)
					}}
				</Swiper>
				<view className="page-delete">
					<Tool icon="trash" onClick={() => setPrompt("delete")} />
				</view>
			</view>

			<view className="pager-row">
				<view className="pager">
					<Tool icon="left" onClick={() => go(index - 1)} />
					<text className="pager-text">{`${index + 1}/${pages.length}`}</text>
					<Tool icon="right" onClick={() => go(index + 1)} />
				</view>
				<view
					className={comparing ? "compare compare-on" : "compare"}
					bindtouchstart={() => setComparing(true)}
					bindtouchend={() => setComparing(false)}
					bindtouchcancel={() => setComparing(false)}
				>
					<Icon name="compare" size={18} />
					<text className="compare-text">Compare</text>
				</view>
			</view>

			<ScrollView
				className="filters"
				scrollOrientation="horizontal"
				scrollviewId="filters"
			>
				{FILTERS.map((filter) => {
					const on = page?.filter === filter.name
					return (
						<Button
							key={filter.name}
							className="filter"
							onClick={() =>
								useScanSession
									.getState()
									.updatePage(index, { filter: filter.name })
							}
						>
							<view className={on ? "tile tile-on" : "tile"}>
								<view className={`swatch ${filter.swatch}`} />
							</view>
							<text className={on ? "filter-label accent" : "filter-label"}>
								{filter.label}
							</text>
						</Button>
					)
				})}
			</ScrollView>

			<view className="toolbar">
				<Tool icon="camera" label="Retake" onClick={() => capture(index)} />
				<Tool icon="rotate" label="Left" onClick={rotate} />
				<Tool
					icon="crop"
					label="Crop"
					onClick={() => navigate({ to: "/crop" })}
				/>
				<Button
					className="confirm"
					onClick={confirm}
					buttonProps={{
						"accessibility-element": true,
						"accessibility-label": "Save"
					}}
				>
					<Icon name="check" />
				</Button>
			</view>

			<Confirm
				show={prompt === "delete"}
				title="Delete this page?"
				action="Delete"
				onCancel={() => setPrompt(null)}
				onConfirm={remove}
			/>
			<Confirm
				show={prompt === "discard"}
				title="Discard unsaved changes?"
				action="Discard"
				onCancel={() => setPrompt(null)}
				onConfirm={() => navigate({ to: "/" })}
			/>
			<Confirm
				show={prompt === "rename"}
				title="Rename"
				action="Save"
				onCancel={() => setPrompt(null)}
				onConfirm={rename}
			>
				<Input
					className="input"
					defaultValue={name}
					confirmType="done"
					onInput={(value) => setDraft(value)}
					onConfirm={rename}
				/>
			</Confirm>
		</view>
	)
}
