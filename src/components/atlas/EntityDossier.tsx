import { useEffect, useMemo, useRef, useState } from 'react'
import { dealTypesOf } from '../../atlas/orgTypes'
import { entitySourceLinks } from '../../atlas/sources'
import type { AtlasEntity, AtlasSocial } from '../../atlas/types'
import { PLATFORM_LABEL, PLATFORM_MARK, displayDomain, mergeSocials, safeHref } from '../../atlas/links'
import { applyOverride, loadOverride, saveOverride } from '../../atlas/overrides'
import { useAtlasPreview } from '../../atlas/useAtlasPreview'
import { accentFor } from '../../atlas/visuals'
import { EntityCover, EntityLogo } from './EntityArt'
import { toneClass } from './AtlasCard'

type Tab = 'overview' | 'site' | 'social' | 'media'
const TABS: Array<{ id: Tab; label: string }> = [
	{ id: 'overview', label: 'Overview' },
	{ id: 'site', label: 'Website' },
	{ id: 'social', label: 'Social' },
	{ id: 'media', label: 'News & posts' },
]

const PLATFORM_COLOR: Record<string, string> = {
	instagram: 'linear-gradient(135deg,#F58529,#DD2A7B 50%,#8134AF)',
	tiktok: 'linear-gradient(135deg,#111,#25F4EE 160%)',
	x: '#111111',
	youtube: '#C4302B',
	facebook: '#1877F2',
	linkedin: '#0A66C2',
	threads: '#1C1C1C',
	other: '#13203B',
}

function formatDate(iso?: string): string | undefined {
	if (!iso) return undefined
	const d = new Date(iso)
	if (Number.isNaN(d.getTime())) return undefined
	return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function ExternalLink({ href, children, className }: { href?: string; children: React.ReactNode; className?: string }) {
	const safe = safeHref(href)
	if (!safe) return null
	return (
		<a href={safe} target="_blank" rel="noopener noreferrer nofollow" className={className}>
			{children}
		</a>
	)
}

function SocialTile({ s }: { s: AtlasSocial }) {
	const label = PLATFORM_LABEL[s.platform] ?? 'Link'
	const body = (
		<>
			<span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-[#FBF7EE]" style={{ background: PLATFORM_COLOR[s.platform] ?? PLATFORM_COLOR.other }}>
				{PLATFORM_MARK[s.platform] ?? '↗'}
			</span>
			<span className="min-w-0 flex-1">
				<span className="block text-sm font-semibold text-[#13203B]">{label}</span>
				<span className="block truncate text-xs text-[#13203B]/65">{s.handle || displayDomain(s.url)}</span>
			</span>
			{s.url && <span className="text-xs font-medium text-[#8A6A3B]">Open ↗</span>}
		</>
	)
	return s.url ? (
		<ExternalLink href={s.url} className="flex items-center gap-3 rounded-xl border border-[#E3D8C3] bg-[#FFFCF5] p-3 transition hover:border-[#B08D57] hover:shadow-sm">
			{body}
		</ExternalLink>
	) : (
		<div className="flex items-center gap-3 rounded-xl border border-dashed border-[#E3D8C3] bg-[#FFFCF5] p-3">{body}</div>
	)
}

function LinkEditor({ entity, onSaved }: { entity: AtlasEntity; onSaved: () => void }) {
	const existing = loadOverride(entity.id)
	const [website, setWebsite] = useState(existing?.website || '')
	const [socials, setSocials] = useState((existing?.socials || []).join('\n'))
	const [open, setOpen] = useState(false)
	if (!open) {
		return (
			<button type="button" onClick={() => setOpen(true)} className="text-xs font-medium text-[#8A6A3B] underline-offset-2 hover:underline">
				Add or fix their links
			</button>
		)
	}
	return (
		<form
			className="space-y-2 rounded-xl border border-[#E3D8C3] bg-[#F6F1E6] p-3"
			onSubmit={e => {
				e.preventDefault()
				saveOverride(entity.id, { website, socials: socials.split(/[\n,]+/) })
				setOpen(false)
				onSaved()
			}}
		>
			<label className="block text-xs font-medium text-[#13203B]">
				Website
				<input value={website} onChange={e => setWebsite(e.target.value)} placeholder="example.com" inputMode="url" className="mt-1 w-full rounded-lg border border-[#E3D8C3] bg-[#FFFCF5] px-3 py-2 text-sm" />
			</label>
			<label className="block text-xs font-medium text-[#13203B]">
				Social links or @handles (one per line)
				<textarea value={socials} onChange={e => setSocials(e.target.value)} rows={3} placeholder={'instagram.com/theirbrand\n@theirbrand'} className="mt-1 w-full rounded-lg border border-[#E3D8C3] bg-[#FFFCF5] px-3 py-2 text-sm" />
			</label>
			<p className="text-[11px] text-[#13203B]/60">Saved on this device only.</p>
			<div className="flex gap-2">
				<button type="submit" className="btn-primary px-3 py-1.5 text-sm">Save links</button>
				<button type="button" onClick={() => setOpen(false)} className="btn-ghost px-3 py-1.5 text-sm">Cancel</button>
			</div>
		</form>
	)
}

type Props = { entity: AtlasEntity | null; onClose: () => void; onOpenNext?: (dir: 1 | -1) => void }

export default function EntityDossier({ entity: raw, onClose, onOpenNext }: Props) {
	const [version, setVersion] = useState(0)
	const entity = useMemo(() => (raw ? applyOverride(raw, loadOverride(raw.id)) : null), [raw, version])
	const [tab, setTab] = useState<Tab>('overview')
	const [liveSite, setLiveSite] = useState(false)
	const { preview, status } = useAtlasPreview(entity?.website, !!entity)
	const panelRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		setTab('overview')
		setLiveSite(false)
		panelRef.current?.scrollTo({ top: 0 })
	}, [raw?.id])

	useEffect(() => {
		if (!raw) return
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose()
			if (e.key === 'ArrowRight' && onOpenNext) onOpenNext(1)
			if (e.key === 'ArrowLeft' && onOpenNext) onOpenNext(-1)
		}
		window.addEventListener('keydown', onKey)
		const prev = document.body.style.overflow
		document.body.style.overflow = 'hidden'
		return () => {
			window.removeEventListener('keydown', onKey)
			document.body.style.overflow = prev
		}
	}, [raw, onClose, onOpenNext])

	if (!entity) return null
	const socials = mergeSocials(entity.socials, preview?.socials)
	const site = preview?.finalUrl || entity.website
	const domain = displayDomain(site)
	const accent = preview?.themeColor || accentFor(entity)
	const newsHref = `https://news.google.com/search?q=${encodeURIComponent(`"${entity.name}"`)}`

	return (
		<div className="fixed inset-0 z-[1000] flex items-end justify-center sm:items-stretch sm:justify-end" role="dialog" aria-modal="true" aria-label={`${entity.name} viewer`}>
			<button type="button" aria-label="Close viewer" onClick={onClose} className="atlas-backdrop absolute inset-0 bg-[#0B1428]/45 backdrop-blur-[2px]" />
			<div ref={panelRef} className="atlas-sheet relative flex max-h-[92vh] w-full flex-col overflow-y-auto rounded-t-3xl bg-[#F6F1E6] shadow-2xl sm:h-full sm:max-h-none sm:w-[min(640px,92vw)] sm:rounded-none sm:rounded-l-3xl">
				<div className="sticky top-0 z-20 flex justify-center bg-transparent pt-2 sm:hidden">
					<span className="h-1.5 w-10 rounded-full bg-[#13203B]/25" />
				</div>
				<div className="relative">
					<EntityCover entity={entity} image={preview?.image} tall className={status === 'loading' ? 'atlas-shimmer' : ''} />
					<div className="absolute right-3 top-3 z-10 flex gap-2">
						{onOpenNext && (
							<>
								<button type="button" onClick={() => onOpenNext(-1)} aria-label="Previous" className="h-9 w-9 rounded-full bg-[#FFFCF5]/90 text-[#13203B] shadow hover:bg-[#FFFCF5]">‹</button>
								<button type="button" onClick={() => onOpenNext(1)} aria-label="Next" className="h-9 w-9 rounded-full bg-[#FFFCF5]/90 text-[#13203B] shadow hover:bg-[#FFFCF5]">›</button>
							</>
						)}
						<button type="button" onClick={onClose} aria-label="Close" className="h-9 w-9 rounded-full bg-[#FFFCF5]/90 text-lg leading-none text-[#13203B] shadow hover:bg-[#FFFCF5]">×</button>
					</div>
					<div className="absolute bottom-4 left-5 right-5 flex items-end gap-4">
						<EntityLogo entity={entity} icon={preview?.icon} size={60} />
						<div className="min-w-0">
							<p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[#FBF7EE]/80">{entity.kind === 'school' ? 'School' : 'Business'}{entity.level ? ` · ${entity.level}` : ''}</p>
							<h2 className="font-serif text-[clamp(1.6rem,4.5vw,2.25rem)] font-semibold leading-[1.05] text-[#FBF7EE] drop-shadow">{entity.name}</h2>
						</div>
					</div>
				</div>
				<div className="h-1" style={{ background: accent }} />

				<div className="flex flex-wrap items-center gap-2 px-5 pt-4">
					{entity.fitLabel && <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${toneClass(entity.fitTone)}`}>{entity.fitLabel}</span>}
					{entity.status && <span className="rounded-full border border-[#E3D8C3] bg-[#FFFCF5] px-3 py-1 text-xs text-[#13203B]/80">{entity.status}</span>}
					{entity.place && <span className="rounded-full border border-[#E3D8C3] bg-[#FFFCF5] px-3 py-1 text-xs text-[#13203B]/80">{entity.place}</span>}
					{typeof entity.rating === 'number' && (
						<span className="rounded-full border border-[#E3D8C3] bg-[#FFFCF5] px-3 py-1 text-xs text-[#13203B]/80">
							★ {entity.rating.toFixed(1)}{entity.reviewCount ? ` (${entity.reviewCount})` : ''}
						</span>
					)}
				</div>
				<div className="flex flex-wrap gap-2 px-5 pt-3">
					{site && (
						<ExternalLink href={site} className="btn-primary px-4 py-2 text-sm">
							Visit {domain} ↗
						</ExternalLink>
					)}
					{socials.slice(0, 4).map(s =>
						s.url ? (
							<ExternalLink key={s.platform + s.url} href={s.url} className="inline-flex items-center gap-1.5 rounded-full border border-[#E3D8C3] bg-[#FFFCF5] px-3 py-2 text-xs font-semibold text-[#13203B] hover:border-[#B08D57]">
								<span className="flex h-5 w-5 items-center justify-center rounded-md text-[9px] text-[#FBF7EE]" style={{ background: PLATFORM_COLOR[s.platform] ?? PLATFORM_COLOR.other }}>{PLATFORM_MARK[s.platform]}</span>
								{PLATFORM_LABEL[s.platform]}
							</ExternalLink>
						) : null,
					)}
				</div>

				<div role="tablist" aria-label="Viewer sections" className="sticky top-0 z-10 mt-4 flex gap-1 overflow-x-auto border-b border-[#E3D8C3] bg-[#F6F1E6]/95 px-4 backdrop-blur">
					{TABS.map(t => (
						<button
							key={t.id}
							role="tab"
							type="button"
							aria-selected={tab === t.id}
							onClick={() => setTab(t.id)}
							className={`relative whitespace-nowrap px-3 py-3 text-sm font-medium transition ${tab === t.id ? 'text-[#13203B]' : 'text-[#13203B]/55 hover:text-[#13203B]'}`}
						>
							{t.label}
							{t.id === 'social' && socials.length > 0 && <span className="ml-1 text-[11px] text-[#8A6A3B]">{socials.length}</span>}
							{t.id === 'media' && preview && preview.posts.length > 0 && <span className="ml-1 text-[11px] text-[#8A6A3B]">{preview.posts.length}</span>}
							{tab === t.id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#B08D57]" />}
						</button>
					))}
				</div>

				<div className="atlas-tab-in flex-1 space-y-5 px-5 py-5" key={tab}>
					{tab === 'overview' && (
						<>
							{(preview?.description || entity.description) && (
								<section>
									<p className="eyebrow">In their words</p>
									<p className="mt-1 font-serif text-lg leading-relaxed text-[#13203B]">{preview?.description || entity.description}</p>
									{preview?.description && entity.description && preview.description !== entity.description && <p className="mt-2 text-sm text-[#13203B]/75">{entity.description}</p>}
								</section>
							)}
							{entity.signals.length > 0 && (
								<section>
									<p className="eyebrow">How it lines up with you</p>
									<ul className="mt-2 space-y-2">
										{entity.signals.map((s, i) => (
											<li key={i} className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-sm ${toneClass(s.tone)}`}>
												<span aria-hidden>{s.tone === 'positive' ? '✓' : s.tone === 'caution' ? '!' : '•'}</span>
												<span>{s.label}</span>
											</li>
										))}
									</ul>
								</section>
							)}
							<section className="grid grid-cols-2 gap-3">
								<button type="button" onClick={() => setTab('site')} className="rounded-xl border border-[#E3D8C3] bg-[#FFFCF5] p-3 text-left hover:border-[#B08D57]">
									<span className="block text-xs text-[#13203B]/60">Website</span>
									<span className="block truncate text-sm font-semibold text-[#13203B]">{domain || 'Not added yet'}</span>
								</button>
								<button type="button" onClick={() => setTab('social')} className="rounded-xl border border-[#E3D8C3] bg-[#FFFCF5] p-3 text-left hover:border-[#B08D57]">
									<span className="block text-xs text-[#13203B]/60">Social</span>
									<span className="block text-sm font-semibold text-[#13203B]">{socials.length ? `${socials.length} account${socials.length > 1 ? 's' : ''}` : 'None found yet'}</span>
								</button>
								<button type="button" onClick={() => setTab('media')} className="col-span-2 rounded-xl border border-[#E3D8C3] bg-[#FFFCF5] p-3 text-left hover:border-[#B08D57]">
									<span className="block text-xs text-[#13203B]/60">Latest from them</span>
									<span className="block truncate text-sm font-semibold text-[#13203B]">{preview?.posts[0]?.title || (status === 'loading' ? 'Reading their site…' : 'See news and posts')}</span>
								</button>
							</section>
							{entity.kind === 'business' && dealTypesOf(entity).length > 0 && (
								<section>
									<p className="eyebrow">Deals this kind of group usually pays for</p>
									<div className="mt-2 flex flex-wrap gap-1.5">
										{dealTypesOf(entity).map(d => (
											<span key={d} className="rounded-full border border-[#B08D57]/40 bg-[#B08D57]/10 px-2.5 py-1 text-xs text-[#13203B]">{d}</span>
										))}
									</div>
								</section>
							)}
							<section>
								<p className="eyebrow">Check them elsewhere</p>
								<div className="mt-2 flex flex-wrap gap-2">
									{entitySourceLinks(entity).map(l => (
										<a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" title={l.note} className="rounded-full border border-[#E3D8C3] bg-[#FFFCF5] px-3 py-1.5 text-xs font-medium text-[#13203B] transition hover:border-[#B08D57]">
											{l.label} ↗
										</a>
									))}
								</div>
							</section>
							{entity.source === 'sample' && (
								<p className="rounded-xl bg-[#F0E9DB] px-3 py-2 text-xs text-[#13203B]/70">This is an example to show the viewer. It isn't a partner or an open deal.</p>
							)}
							<LinkEditor entity={entity} onSaved={() => setVersion(v => v + 1)} />
						</>
					)}

					{tab === 'site' && (
						<section className="space-y-3">
							<div className="overflow-hidden rounded-2xl border border-[#E3D8C3] bg-[#FFFCF5] shadow-[0_20px_50px_-30px_rgba(19,32,59,.6)]">
								<div className="flex items-center gap-2 border-b border-[#E3D8C3] bg-[#F0E9DB] px-3 py-2">
									<span className="flex gap-1.5" aria-hidden>
										<span className="h-2.5 w-2.5 rounded-full bg-[#7A1F2B]/60" />
										<span className="h-2.5 w-2.5 rounded-full bg-[#B08D57]/70" />
										<span className="h-2.5 w-2.5 rounded-full bg-[#2F5D46]/60" />
									</span>
									<span className="flex-1 truncate rounded-md bg-[#FFFCF5] px-2 py-1 text-center text-xs text-[#13203B]/70">{domain || 'No website yet'}</span>
								</div>
								{liveSite && site && preview?.embeddable ? (
									<iframe
										title={`${entity.name} website`}
										src={site}
										className="h-[60vh] w-full bg-white"
										sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
										referrerPolicy="no-referrer"
										loading="lazy"
									/>
								) : (
									<div>
										<EntityCover entity={entity} image={preview?.image} className={status === 'loading' ? 'atlas-shimmer' : ''} />
										<div className="space-y-1 p-4">
											<p className="text-xs text-[#13203B]/55">{preview?.siteName || domain}</p>
											<p className="font-serif text-lg font-semibold text-[#13203B]">{preview?.title || entity.name}</p>
											{preview?.description && <p className="text-sm text-[#13203B]/75">{preview.description}</p>}
											{status === 'none' && site && <p className="text-sm text-[#13203B]/60">Their site didn't share a preview. You can still open it.</p>}
											{!site && <p className="text-sm text-[#13203B]/60">No website saved yet. Add one under Overview.</p>}
										</div>
									</div>
								)}
							</div>
							<div className="flex flex-wrap gap-2">
								{site && (
									<ExternalLink href={site} className="btn-primary px-4 py-2 text-sm">
										Open full site ↗
									</ExternalLink>
								)}
								{site && preview?.embeddable && (
									<button type="button" onClick={() => setLiveSite(v => !v)} className="btn-secondary px-4 py-2 text-sm">
										{liveSite ? 'Show summary' : 'Browse it here'}
									</button>
								)}
							</div>
							{site && preview && !preview.embeddable && <p className="text-xs text-[#13203B]/55">This site only opens in its own tab.</p>}
						</section>
					)}

					{tab === 'social' && (
						<section className="space-y-3">
							{socials.length > 0 ? (
								<div className="grid gap-2 sm:grid-cols-2">
									{socials.map(s => (
										<SocialTile key={`${s.platform}:${s.url || s.handle}`} s={s} />
									))}
								</div>
							) : (
								<p className="text-sm text-[#13203B]/70">{status === 'loading' ? 'Looking for their accounts on their website…' : 'No social accounts found on their website yet.'}</p>
							)}
							<p className="text-xs text-[#13203B]/55">Look at what they post, who they already work with, and whether their audience looks like yours.</p>
							<LinkEditor entity={entity} onSaved={() => setVersion(v => v + 1)} />
						</section>
					)}

					{tab === 'media' && (
						<section className="space-y-3">
							{preview && preview.posts.length > 0 ? (
								<ol className="space-y-3">
									{preview.posts.map((p, i) => (
										<li key={p.url + i}>
											<ExternalLink href={p.url} className="group flex gap-3 rounded-xl border border-[#E3D8C3] bg-[#FFFCF5] p-3 transition hover:border-[#B08D57]">
												{p.image ? (
													<img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-16 w-24 shrink-0 rounded-lg object-cover" onError={e => (e.currentTarget.style.display = 'none')} />
												) : (
													<span className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg font-serif text-xl text-[#FBF7EE]" style={{ background: accent }}>
														{String(i + 1).padStart(2, '0')}
													</span>
												)}
												<span className="min-w-0">
													<span className="line-clamp-2 block text-sm font-semibold text-[#13203B] group-hover:underline">{p.title}</span>
													{formatDate(p.date) && <span className="mt-1 block text-xs text-[#13203B]/55">{formatDate(p.date)}</span>}
												</span>
											</ExternalLink>
										</li>
									))}
								</ol>
							) : (
								<p className="text-sm text-[#13203B]/70">{status === 'loading' ? 'Reading their latest posts…' : "Their site doesn't publish a news feed we can read."}</p>
							)}
							<ExternalLink href={newsHref} className="btn-secondary inline-flex px-4 py-2 text-sm">
								Search recent news ↗
							</ExternalLink>
						</section>
					)}
				</div>
			</div>
		</div>
	)
}
