import { useMemo, useState } from 'react'
import { sponsorSourceGroups } from '../../atlas/sources'
import { ORG_TYPE_HINT, ORG_TYPE_LABEL, DEAL_TYPES } from '../../atlas/orgTypes'
import type { AtlasOrgType } from '../../atlas/types'
import { nonprofitSearchEnabled, stateFromArea } from '../../atlas/nonprofits'
import NonprofitFinder from './NonprofitFinder'

type Props = { area?: string; school?: string; sport?: string }

const WHO: AtlasOrgType[] = ['local-business', 'brand', 'nonprofit', 'booster', 'alumni', 'collective', 'event', 'open-call', 'agency']

/** Where sponsors hide: every kind of group that pays athletes, and where to search for each. */
export default function SponsorSources({ area: areaProp, school, sport }: Props) {
	const [open, setOpen] = useState(false)
	const [area, setArea] = useState(areaProp || '')
	const groups = useMemo(() => sponsorSourceGroups({ area, school, sport }), [area, school, sport])
	return (
		<section className="rounded-3xl border border-[#E3D8C3] bg-[#FFFCF5]" data-testid="sponsor-sources">
			<button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left">
				<span>
					<span className="block text-[11px] font-semibold uppercase tracking-[.2em] text-[#8A6A3B]">Find more sponsors</span>
					<span className="mt-0.5 block font-serif text-lg font-semibold text-[#13203B]">Everyone who pays athletes, and where to find them</span>
				</span>
				<span className={`text-xl text-[#8A6A3B] transition ${open ? 'rotate-45' : ''}`} aria-hidden>+</span>
			</button>
			{open && (
				<div className="space-y-5 border-t border-[#E3D8C3] px-5 py-5">
					<div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
						{WHO.map(t => (
							<div key={t} className="w-52 shrink-0 rounded-2xl bg-[#F6F1E6] p-3">
								<p className="text-sm font-semibold text-[#13203B]">{ORG_TYPE_LABEL[t]}</p>
								<p className="mt-1 text-xs leading-relaxed text-[#13203B]/70">{ORG_TYPE_HINT[t]}</p>
							</div>
						))}
					</div>
					<label className="block text-sm text-[#13203B]">
						<span className="text-xs text-[#13203B]/60">Search around</span>
						<input value={area} onChange={e => setArea(e.target.value)} placeholder="City and state, like Eugene, OR" className="mt-1 w-full rounded-full border border-[#E3D8C3] bg-white px-4 py-2 text-sm" />
					</label>
					<div className="grid gap-4 md:grid-cols-2">
						{groups.map(g => (
							<div key={g.id}>
								<p className="eyebrow">{g.title}</p>
								<ul className="mt-2 space-y-1.5">
									{g.links.map(l => (
										<li key={l.label}>
											<a href={l.href} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-3 rounded-xl border border-[#E3D8C3] bg-white px-3 py-2 transition hover:border-[#B08D57]">
												<span className="min-w-0">
													<span className="block text-sm font-semibold text-[#13203B]">{l.label}</span>
													<span className="block truncate text-xs text-[#13203B]/65">{l.note}</span>
												</span>
												<span className="text-[#8A6A3B] transition group-hover:translate-x-0.5" aria-hidden>↗</span>
											</a>
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
					{nonprofitSearchEnabled() && <NonprofitFinder defaultState={stateFromArea(area)} />}
					<div>
						<p className="eyebrow">Every kind of NIL pay to ask about</p>
						<div className="mt-2 flex flex-wrap gap-1.5">
							{DEAL_TYPES.map(d => (
								<span key={d} className="rounded-full border border-[#E3D8C3] px-2.5 py-1 text-xs text-[#13203B]/80">{d}</span>
							))}
						</div>
					</div>
					<p className="text-xs text-[#13203B]/55">These open each site's own search. Save what you find in Discover and it shows up on your Atlas.</p>
				</div>
			)}
		</section>
	)
}
