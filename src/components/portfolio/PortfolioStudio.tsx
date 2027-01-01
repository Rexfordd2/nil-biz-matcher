import { useRef, useState } from 'react'
import type { PortfolioPost, PortfolioSettings } from '../../types'
import { COLOR_PRESETS, DESIGNS, designTokens, hexColor, type DesignId } from '../../portfolio/designs'
import { cloudMediaEnabled, deleteCloudMedia, uploadCloudPhoto, uploadCloudVideo } from '../../portfolio/cloudMedia'
import { cloudPathOf, isCloudMedia } from '../../portfolio/cloudPath'
import PortfolioReferences from './PortfolioReferences'
import { MAX_PHOTO_POSTS, MAX_POSTS, cleanPosts, deleteDeviceVideo, isDeviceVideo, newPostId, parseVideoLink, resizePhoto, saveDeviceVideo } from '../../portfolio/media'

type Props = {
	value: PortfolioSettings
	onChange: (next: PortfolioSettings) => void
	/** Colors from the athlete's media kit, used until they pick their own. */
	fallbackColors?: string[]
	minorsMode?: boolean
	/** Signed links for cloud photos, so their thumbnails show. */
	mediaUrls?: Record<string, string>
	/** On the demo page nothing is saved. */
	demo?: boolean
}

type Tab = 'design' | 'colors' | 'posts' | 'references'

function DesignSwatch({ id, primary, secondary, selected, onPick }: { id: DesignId; primary: string; secondary: string; selected: boolean; onPick: () => void }) {
	const d = DESIGNS.find(x => x.id === id)!
	const t = designTokens(id, primary, secondary)
	return (
		<button
			type="button"
			onClick={onPick}
			aria-pressed={selected}
			className={`w-40 shrink-0 overflow-hidden rounded-2xl border text-left transition sm:w-auto ${selected ? 'border-[#13203B] shadow-[0_0_0_2px_#13203B]' : 'border-[#E3D8C3] hover:border-[#B08D57]'}`}
		>
			<div className="relative h-24 overflow-hidden px-3 py-3" style={{ background: t.bg, color: t.fg }}>
				{id === 'letterman' && <div className="absolute inset-x-0 top-0 h-2" style={{ background: `repeating-linear-gradient(180deg, ${t.primary} 0 3px, ${t.secondary} 3px 5px)` }} />}
				{id === 'voltage' && <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full blur-xl" style={{ background: t.primary, opacity: 0.7 }} />}
				{id === 'frontpage' && <div className="absolute inset-x-3 top-2 border-y text-[7px] uppercase tracking-[.25em]" style={{ borderColor: t.fg }}>&nbsp;</div>}
				<div className="relative mt-5 text-2xl font-bold leading-none" style={{ fontFamily: t.font, fontStyle: id === 'mixtape' || id === 'frontpage' ? 'italic' : undefined, textTransform: id === 'mixtape' ? 'uppercase' : undefined }}>
					Jordan
				</div>
				<div className="relative text-2xl font-bold leading-none" style={{ fontFamily: t.font, color: t.accentText, fontStyle: id === 'mixtape' || id === 'frontpage' ? 'italic' : undefined, textTransform: id === 'mixtape' ? 'uppercase' : undefined }}>
					Reyes
				</div>
			</div>
			<div className="bg-[#FFFCF5] px-3 py-2">
				<p className="text-sm font-semibold text-[#13203B]">{d.name}</p>
				<p className="line-clamp-2 text-[11px] leading-snug text-[#13203B]/65">{d.line}</p>
			</div>
		</button>
	)
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
	const [text, setText] = useState(value)
	return (
		<label className="flex items-center gap-3 rounded-2xl border border-[#E3D8C3] bg-white px-3 py-2">
			<input type="color" value={value} onChange={e => { onChange(e.target.value); setText(e.target.value) }} className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0" aria-label={`${label} color picker`} />
			<span className="min-w-0 flex-1">
				<span className="block text-xs text-[#13203B]/60">{label}</span>
				<input
					value={text}
					onChange={e => {
						setText(e.target.value)
						const h = hexColor(e.target.value)
						if (h) onChange(h)
					}}
					className="w-full bg-transparent font-mono text-sm uppercase text-[#13203B] outline-none"
					aria-label={`${label} color code`}
					spellCheck={false}
				/>
			</span>
		</label>
	)
}

/** The athlete's controls for their page: pick a design, set brand colors, post photos and videos. */
export default function PortfolioStudio({ value, onChange, fallbackColors = [], minorsMode, demo, mediaUrls = {} }: Props) {
	const [tab, setTab] = useState<Tab>('design')
	const [busy, setBusy] = useState<string | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [link, setLink] = useState('')
	const photoInput = useRef<HTMLInputElement>(null)
	const videoInput = useRef<HTMLInputElement>(null)

	const fb = fallbackColors.map(hexColor).filter(Boolean) as string[]
	const primary = hexColor(value.primary) || fb[0] || '#b08d57'
	const secondary = hexColor(value.secondary) || fb[1] || '#13203b'
	const design = (DESIGNS.find(d => d.id === value.design)?.id || 'primetime') as DesignId
	const posts = cleanPosts(value.posts)
	const cloud = !demo && cloudMediaEnabled()
	const photoCount = posts.filter(p => p.kind === 'photo' && !isCloudMedia(p.src)).length
	const photoLimitHit = !cloud && photoCount >= MAX_PHOTO_POSTS
	const full = posts.length >= MAX_POSTS

	const set = (patch: Partial<PortfolioSettings>) => onChange({ ...value, ...patch })
	const setPosts = (next: PortfolioPost[]) => set({ posts: next })

	async function addPhotos(files: FileList | null) {
		if (!files?.length) return
		setError(null)
		const room = cloud ? MAX_POSTS - posts.length : Math.min(MAX_PHOTO_POSTS - photoCount, MAX_POSTS - posts.length)
		if (room <= 0) return setError(cloud ? `You can have up to ${MAX_POSTS} posts. Remove one to add another.` : `You can post up to ${MAX_PHOTO_POSTS} photos. Remove one to add another.`)
		setBusy('Adding photos…')
		const added: PortfolioPost[] = []
		try {
			for (const f of Array.from(files).slice(0, room)) {
				const small = await resizePhoto(f)
				let src = small
				if (cloud) {
					try {
						src = await uploadCloudPhoto(small)
					} catch {
						// Keep it on the device if the upload fails, as long as there is room.
						if (photoCount + added.filter(a => !isCloudMedia(a.src)).length >= MAX_PHOTO_POSTS) throw new Error("A photo couldn't be uploaded. Check your connection and try again.")
					}
				}
				added.push({ id: newPostId(), kind: 'photo', src, createdAt: Date.now() })
			}
			if (files.length > room) setError(`Added ${room}. The rest would go over the limit.`)
		} catch (e) {
			setError(e instanceof Error ? e.message : "That photo couldn't be added.")
		} finally {
			setBusy(null)
			if (added.length) setPosts([...added, ...posts])
		}
	}

	async function addVideoFile(files: FileList | null) {
		const f = files?.[0]
		if (!f) return
		setError(null)
		if (full) return setError(`You can have up to ${MAX_POSTS} posts.`)
		setBusy(cloud ? 'Uploading video…' : 'Saving video…')
		try {
			let src: string
			if (cloud) {
				try {
					src = await uploadCloudVideo(f)
				} catch (e) {
					if (e instanceof Error && /50 MB|MP4|type/i.test(e.message)) throw e
					src = await saveDeviceVideo(f)
					setError("The upload didn't go through, so this video is saved on this device only.")
				}
			} else src = await saveDeviceVideo(f)
			setPosts([{ id: newPostId(), kind: 'video', src, createdAt: Date.now() }, ...posts])
		} catch (e) {
			setError(e instanceof Error ? e.message : "That video couldn't be saved.")
		} finally {
			setBusy(null)
		}
	}

	function addLink() {
		setError(null)
		const v = parseVideoLink(link.trim())
		if (!v) return setError('Paste a full https link from YouTube, Hudl, TikTok, Instagram, Vimeo or X.')
		if (full) return setError(`You can have up to ${MAX_POSTS} posts.`)
		setPosts([{ id: newPostId(), kind: 'video', src: v.url, createdAt: Date.now() }, ...posts])
		setLink('')
	}

	function move(i: number, d: -1 | 1) {
		const j = i + d
		if (j < 0 || j >= posts.length) return
		const next = [...posts]
		;[next[i], next[j]] = [next[j], next[i]]
		setPosts(next)
	}

	function remove(i: number) {
		const p = posts[i]
		if (isDeviceVideo(p.src)) void deleteDeviceVideo(p.src)
		if (isCloudMedia(p.src)) void deleteCloudMedia(p.src)
		setPosts(posts.filter((_, k) => k !== i))
	}

	const tabBtn = (t: Tab, label: string) => (
		<button type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${tab === t ? 'bg-[#13203B] text-[#FBF7EE]' : 'text-[#13203B] hover:bg-[#F0E9DB]'}`}>
			{label}
		</button>
	)

	return (
		<section className="no-print rounded-3xl border border-[#E3D8C3] bg-[#FFFCF5] p-4 sm:p-5" data-testid="portfolio-studio">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#8A6A3B]">Brand studio</p>
					<p className="font-serif text-lg font-semibold text-[#13203B]">Make the page yours</p>
				</div>
				<div className="flex rounded-full border border-[#E3D8C3] bg-white p-0.5" role="tablist" aria-label="Brand studio">
					{tabBtn('design', 'Design')}
					{tabBtn('colors', 'Colors')}
					{tabBtn('posts', `Posts${posts.length ? ` ${posts.length}` : ''}`)}
					{tabBtn('references', 'References')}
				</div>
			</div>

			<div className="mt-4">
				{tab === 'design' && (
					<div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 sm:grid sm:grid-cols-5 sm:overflow-visible">
						{DESIGNS.map(d => (
							<DesignSwatch key={d.id} id={d.id} primary={primary} secondary={secondary} selected={design === d.id} onPick={() => set({ design: d.id })} />
						))}
					</div>
				)}

				{tab === 'colors' && (
					<div className="space-y-4">
						<div className="grid gap-3 sm:grid-cols-2">
							<ColorField key={`p${primary}`} label="Main brand color" value={primary} onChange={v => set({ primary: v })} />
							<ColorField key={`s${secondary}`} label="Second color" value={secondary} onChange={v => set({ secondary: v })} />
						</div>
						<div>
							<p className="text-xs text-[#13203B]/60">Start from a pair</p>
							<div className="mt-2 flex flex-wrap gap-2">
								{COLOR_PRESETS.map(c => (
									<button key={c.name} type="button" onClick={() => set({ primary: c.primary, secondary: c.secondary })} className="flex items-center gap-2 rounded-full border border-[#E3D8C3] bg-white py-1 pl-1 pr-3 text-xs text-[#13203B] hover:border-[#B08D57]">
										<span className="flex">
											<span className="h-5 w-5 rounded-full border border-black/10" style={{ background: c.primary }} />
											<span className="-ml-1.5 h-5 w-5 rounded-full border border-black/10" style={{ background: c.secondary }} />
										</span>
										{c.name}
									</button>
								))}
							</div>
						</div>
						{designTokens(design, primary, secondary).accentText !== primary && (
							<p className="text-xs text-[#13203B]/65">On this design your main color is shifted a little for text, so words stay easy to read. Buttons and fills use it exactly.</p>
						)}
					</div>
				)}

				{tab === 'posts' && (
					<div className="space-y-4">
						<div className="grid gap-2 sm:grid-cols-3">
							<button type="button" disabled={Boolean(busy) || photoLimitHit || full} onClick={() => photoInput.current?.click()} className="btn-primary px-4 py-2.5 text-sm disabled:opacity-50">
								Add photos
							</button>
							<button type="button" disabled={Boolean(busy) || full} onClick={() => videoInput.current?.click()} className="btn-secondary px-4 py-2.5 text-sm disabled:opacity-50">
								Add a video file
							</button>
							<div className="flex gap-2">
								<input value={link} onChange={e => setLink(e.target.value)} onKeyDown={e => e.key === 'Enter' && addLink()} placeholder="Or paste a video link" aria-label="Video link" className="min-w-0 flex-1 rounded-full border border-[#E3D8C3] bg-white px-3 py-2 text-sm" />
								<button type="button" onClick={addLink} disabled={!link.trim()} className="btn-secondary shrink-0 px-3 py-2 text-sm disabled:opacity-50">
									Add
								</button>
							</div>
						</div>
						<input ref={photoInput} type="file" accept="image/*" multiple hidden onChange={e => { void addPhotos(e.target.files); e.target.value = '' }} />
						<input ref={videoInput} type="file" accept="video/*" hidden onChange={e => { void addVideoFile(e.target.files); e.target.value = '' }} />
						{busy && <p className="text-sm text-[#13203B]/70">{busy}</p>}
						{error && <p className="rounded-xl bg-[#7A1F2B]/10 px-3 py-2 text-sm text-[#7A1F2B]">{error}</p>}
						<p className="text-xs leading-relaxed text-[#13203B]/60">
							Photos are resized on your phone, and the hidden location in them is removed. {cloud ? 'Photos and video files (up to 50 MB) are stored privately in your account and show on your page and share link.' : 'Video files stay on this device for now, so only you see them here; a YouTube, Hudl or TikTok link shows to everyone.'}
							{minorsMode ? ' Minors\' mode is on: leave out anything that shows your home, school schedule or where you will be.' : ''}
							{demo ? ' This is the demo page, so nothing you add is saved.' : ''}
						</p>
						{posts.length > 0 && (
							<ul className="space-y-2">
								{posts.map((p, i) => {
									const v = p.kind === 'video' && !isDeviceVideo(p.src) && !isCloudMedia(p.src) ? parseVideoLink(p.src) : undefined
									return (
										<li key={p.id} className="flex items-center gap-3 rounded-2xl border border-[#E3D8C3] bg-white p-2">
											<div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F0E9DB] text-[10px] font-semibold uppercase text-[#13203B]/70">
												{p.kind === 'photo' && /^(data:image\/|https:)/i.test(p.src) ? <img src={p.src} alt="" className="h-full w-full object-cover" /> : p.kind === 'photo' && mediaUrls[cloudPathOf(p.src) || ''] ? <img src={mediaUrls[cloudPathOf(p.src) || '']} alt="" className="h-full w-full object-cover" /> : p.kind === 'photo' ? 'Photo' : isDeviceVideo(p.src) || isCloudMedia(p.src) ? 'Video' : v?.platform || 'Video'}
											</div>
											<input
												value={p.caption || ''}
												onChange={e => setPosts(posts.map((x, k) => (k === i ? { ...x, caption: e.target.value.slice(0, 280) } : x)))}
												placeholder="Add a caption"
												aria-label="Caption"
												className="min-w-0 flex-1 bg-transparent text-sm text-[#13203B] outline-none"
											/>
											<div className="flex shrink-0 items-center gap-1">
												<button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="h-8 w-8 rounded-full text-[#13203B] hover:bg-[#F0E9DB] disabled:opacity-30">↑</button>
												<button type="button" onClick={() => move(i, 1)} disabled={i === posts.length - 1} aria-label="Move down" className="h-8 w-8 rounded-full text-[#13203B] hover:bg-[#F0E9DB] disabled:opacity-30">↓</button>
												<button type="button" onClick={() => remove(i)} aria-label="Remove post" className="h-8 w-8 rounded-full text-[#7A1F2B] hover:bg-[#7A1F2B]/10">✕</button>
											</div>
										</li>
									)
								})}
							</ul>
						)}
						<p className="text-xs text-[#13203B]/50">
							{posts.length} of {MAX_POSTS} posts{cloud ? '' : ` · ${photoCount} of ${MAX_PHOTO_POSTS} photos`}
						</p>
					</div>
				)}

				{tab === 'references' && <PortfolioReferences value={value.references || []} onChange={references => set({ references })} minorsMode={Boolean(minorsMode)} />}
			</div>
		</section>
	)
}
