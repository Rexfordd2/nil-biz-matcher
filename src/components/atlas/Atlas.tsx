import './atlas.css'
import { Component, Suspense, lazy, useCallback, useMemo, useState, type ReactNode } from 'react'
import type { AtlasEntity, AtlasKind, AtlasOrgType } from '../../atlas/types'
import { ORG_TYPE_LABEL, orgTypeOf } from '../../atlas/orgTypes'
import SponsorSources from './SponsorSources'
import { SAMPLE_ATLAS } from '../../atlas/sample'
import AtlasCard from './AtlasCard'
import EntityDossier from './EntityDossier'

// Loaded on demand so the map library only comes in when the Atlas opens.
const AtlasMap = lazy(() => import('./AtlasMap'))

/** Keeps a map or viewer problem from blanking the whole page. */
class Contained extends Component<{ children: ReactNode; fallback: ReactNode; resetKey?: string | null }, { failed: boolean; key?: string | null }> {
	state = { failed: false, key: this.props.resetKey }
	static getDerivedStateFromError() {
		return { failed: true }
	}
	static getDerivedStateFromProps(props: { resetKey?: string | null }, state: { failed: boolean; key?: string | null }) {
		return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null
	}
	componentDidCatch(error: unknown) {
		console.error('[atlas]', error)
	}
	render() {
		return this.state.failed ? this.props.fallback : this.props.children
	}
}

type Props = {
	entities: AtlasEntity[]
	onFindBusinesses?: () => void
	onFindSchools?: () => void
	/** Always show the example entries (used on the demo page). */
	sampleOnly?: boolean
	/** The athlete's own area, school and sport, to aim the sponsor searches. */
	hints?: { area?: string; school?: string; sport?: string }
}

type KindFilter = 'all' | AtlasKind

export default function Atlas({ entities, onFindBusinesses, onFindSchools, sampleOnly, hints }: Props) {
	const usingSample = sampleOnly || entities.length === 0
	const all = usingSample ? SAMPLE_ATLAS : entities
	const [kind, setKind] = useState<KindFilter>('all')
	const [q, setQ] = useState('')
	const [category, setCategory] = useState<string>('')
	const [who, setWho] = useState<AtlasOrgType | ''>('')
	const [view, setView] = useState<'map' | 'gallery'>('gallery')
	const [openId, setOpenId] = useState<string | null>(null)
	const [hoverId, setHoverId] = useState<string | null>(null)

	const counts = useMemo(
		() => ({ all: all.length, business: all.filter(e => e.kind === 'business').length, school: all.filter(e => e.kind === 'school').length }),
		[all],
	)

	const whoCounts = useMemo(() => {
		const m = new Map<AtlasOrgType, number>()
		for (const e of all) if (e.kind === 'business') m.set(orgTypeOf(e), (m.get(orgTypeOf(e)) || 0) + 1)
		return [...m.entries()].sort((a, b) => b[1] - a[1])
	}, [all])

	const chapters = useMemo(() => {
		const m = new Map<string, number>()
		for (const e of all) if (kind === 'all' || e.kind === kind) m.set(e.category || 'Other', (m.get(e.category || 'Other') || 0) + 1)
		return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
	}, [all, kind])

	const shown = useMemo(() => {
		const needle = q.trim().toLowerCase()
		return all.filter(e => {
			if (kind !== 'all' && e.kind !== kind) return false
			if (who && orgTypeOf(e) !== who) return false
			if (category && (e.category || 'Other') !== category) return false
			if (!needle) return true
			return [e.name, e.subtitle, e.place, e.category].some(v => v?.toLowerCase().includes(needle))
		})
	}, [all, kind, who, category, q])

	const open = shown.find(e => e.id === openId) || all.find(e => e.id === openId) || null
	const step = useCallback(
		(dir: 1 | -1) => {
			if (!shown.length) return
			const i = shown.findIndex(e => e.id === openId)
			const next = shown[(i + dir + shown.length) % shown.length]
			setOpenId(next.id)
		},
		[shown, openId],
	)

	const chip = (active: boolean) =>
		`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${active ? 'border-[#13203B] bg-[#13203B] text-[#FBF7EE]' : 'border-[#E3D8C3] bg-[#FFFCF5] text-[#13203B] hover:border-[#B08D57]'}`

	return (
		<div className="atlas space-y-5">
			<header className="atlas-hero relative overflow-hidden rounded-3xl bg-[#0E2347] px-5 py-7 sm:px-8 sm:py-9">
				<div aria-hidden className="atlas-hero-glow absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#B08D57]/35 blur-3xl" />
				<div aria-hidden className="absolute inset-0 opacity-[.07] [background-image:radial-gradient(#FBF7EE_1px,transparent_1px)] [background-size:18px_18px]" />
				<div className="relative max-w-2xl">
					<p className="text-[11px] font-semibold uppercase tracking-[.22em] text-[#D9BF8C]">The Atlas</p>
					<h1 className="mt-2 font-serif text-[clamp(1.9rem,5vw,3rem)] font-semibold leading-[1.02] text-[#FBF7EE]">Know who you'd stand next to.</h1>
					<p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#FBF7EE]/80">
						Every business, sponsor and school on one map. Open any of them to see their website, social accounts and latest news before you reach out.
					</p>
					<div className="mt-5 flex flex-wrap gap-2 text-sm">
						<span className="rounded-full bg-[#FBF7EE]/10 px-3 py-1 text-[#FBF7EE]">{counts.business} businesses</span>
						<span className="rounded-full bg-[#FBF7EE]/10 px-3 py-1 text-[#FBF7EE]">{counts.school} schools</span>
					</div>
				</div>
			</header>

			{usingSample && (
				<div className="flex flex-col gap-3 rounded-2xl border border-[#B08D57]/40 bg-[#FFFCF5] p-4 sm:flex-row sm:items-center sm:justify-between">
					<p className="text-sm text-[#13203B]/80">
						{sampleOnly ? 'These are examples to show the viewer.' : "You haven't saved any businesses or schools yet, so these examples show how it works."} None of them is a partner or an open deal.
					</p>
					{!sampleOnly && (onFindBusinesses || onFindSchools) && (
						<div className="flex shrink-0 gap-2">
							{onFindBusinesses && <button type="button" onClick={onFindBusinesses} className="btn-primary px-3 py-1.5 text-sm">Find businesses</button>}
							{onFindSchools && <button type="button" onClick={onFindSchools} className="btn-secondary px-3 py-1.5 text-sm">Find schools</button>}
						</div>
					)}
				</div>
			)}

			<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
				<div className="flex flex-wrap gap-2" role="group" aria-label="Show">
					<button type="button" aria-pressed={kind === 'all'} className={chip(kind === 'all')} onClick={() => { setKind('all'); setCategory('') }}>Both {counts.all}</button>
					<button type="button" aria-pressed={kind === 'business'} className={chip(kind === 'business')} onClick={() => { setKind('business'); setCategory('') }}>Businesses only {counts.business}</button>
					<button type="button" aria-pressed={kind === 'school'} className={chip(kind === 'school')} onClick={() => { setKind('school'); setCategory(''); setWho('') }}>Schools only {counts.school}</button>
				</div>
				<div className="flex gap-2">
					<input
						type="search"
						value={q}
						onChange={e => setQ(e.target.value)}
						placeholder="Search name, city or type"
						aria-label="Search the atlas"
						className="w-full min-w-0 rounded-full border border-[#E3D8C3] bg-[#FFFCF5] px-4 py-2 text-sm lg:w-72"
					/>
					<div className="flex shrink-0 rounded-full border border-[#E3D8C3] bg-[#FFFCF5] p-0.5 lg:hidden" role="group" aria-label="View">
						<button type="button" onClick={() => setView('gallery')} aria-pressed={view === 'gallery'} className={`rounded-full px-3 py-1.5 text-sm ${view === 'gallery' ? 'bg-[#13203B] text-[#FBF7EE]' : 'text-[#13203B]'}`}>Cards</button>
						<button type="button" onClick={() => setView('map')} aria-pressed={view === 'map'} className={`rounded-full px-3 py-1.5 text-sm ${view === 'map' ? 'bg-[#13203B] text-[#FBF7EE]' : 'text-[#13203B]'}`}>Map</button>
					</div>
				</div>
			</div>

			{kind !== 'school' && whoCounts.length > 1 && (
				<div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Who is paying">
					<span className="shrink-0 pr-1 text-xs font-medium text-[#13203B]/55">Who's paying</span>
					<button type="button" aria-pressed={who === ''} onClick={() => setWho('')} className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${who === '' ? 'bg-[#B08D57] text-[#13203B]' : 'bg-[#F0E9DB] text-[#13203B]/80 hover:bg-[#E3D8C3]'}`}>
						Everyone
					</button>
					{whoCounts.map(([t, n]) => (
						<button key={t} type="button" aria-pressed={who === t} onClick={() => setWho(w => (w === t ? '' : t))} className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${who === t ? 'bg-[#B08D57] text-[#13203B]' : 'bg-[#F0E9DB] text-[#13203B]/80 hover:bg-[#E3D8C3]'}`}>
							{ORG_TYPE_LABEL[t]} {n}
						</button>
					))}
				</div>
			)}

			{chapters.length > 1 && (
				<nav aria-label="Categories" className="atlas-index -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
					{chapters.map(([name, n], i) => (
						<button
							key={name}
							type="button"
							onClick={() => setCategory(c => (c === name ? '' : name))}
							className={`group flex shrink-0 items-baseline gap-2 border-b-2 px-3 py-2 text-left transition ${category === name ? 'border-[#B08D57]' : 'border-transparent hover:border-[#E3D8C3]'}`}
						>
							<span className="font-serif text-xs text-[#8A6A3B]">{String(i + 1).padStart(2, '0')}</span>
							<span className="text-sm font-medium text-[#13203B]">{name}</span>
							<span className="text-xs text-[#13203B]/50">{n}</span>
						</button>
					))}
				</nav>
			)}

			<div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
				<div className={`${view === 'map' ? 'block' : 'hidden'} lg:block`}>
					<div className="lg:sticky lg:top-4">
						<Contained fallback={<p className="rounded-2xl border border-dashed border-[#E3D8C3] p-8 text-center text-sm text-[#13203B]/70">The map couldn't load. The cards still work.</p>}>
						<Suspense fallback={<div className="atlas-shimmer relative h-[62vh] rounded-2xl border border-[#E3D8C3] bg-[#F0E9DB] lg:h-[calc(100vh-8rem)] lg:max-h-[760px]" />}>
							<AtlasMap entities={shown} selectedId={hoverId || openId} onSelect={setOpenId} className="h-[62vh] lg:h-[calc(100vh-8rem)] lg:max-h-[760px]" />
						</Suspense>
						</Contained>
					</div>
				</div>
				<div className={`${view === 'gallery' ? 'block' : 'hidden'} lg:block`}>
					{shown.length === 0 ? (
						<p className="rounded-2xl border border-dashed border-[#E3D8C3] p-8 text-center text-sm text-[#13203B]/70">Nothing matches that search.</p>
					) : (
						<div className="grid gap-4 sm:grid-cols-2">
							{shown.map((e, i) => (
								<AtlasCard key={e.id} entity={e} index={i} selected={e.id === openId} onOpen={setOpenId} onHover={setHoverId} />
							))}
						</div>
					)}
				</div>
			</div>

			<SponsorSources area={hints?.area} school={hints?.school} sport={hints?.sport} />

			<Contained resetKey={openId} fallback={null}>
				<EntityDossier entity={open} onClose={() => setOpenId(null)} onOpenNext={shown.length > 1 ? step : undefined} />
			</Contained>
		</div>
	)
}
