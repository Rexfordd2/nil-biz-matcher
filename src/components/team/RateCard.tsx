import { useMemo, useState } from 'react'
import { PLATFORM_LABEL, RATE_CARD_NOTE, buildRateCard, totalFollowers, type Level, type Market, type Platform } from '../../business/rateCard'
import { loadRateCard, saveRateCard, type SavedRateCard } from '../../business/rateCardStore'

const money = (n: number) => `$${n.toLocaleString('en-US')}`
const PLATFORMS: Platform[] = ['instagram', 'tiktok', 'youtube', 'x', 'other']
const sel = 'rounded-xl border border-[#E3D8C3] bg-white px-3 py-2 text-sm text-[#13203B]'

/** Starting prices for posts, appearances and camps, from the athlete's own numbers. */
export default function RateCard() {
	const [saved, setSaved] = useState<SavedRateCard>(() => loadRateCard())
	const lines = useMemo(() => buildRateCard(saved.inputs), [saved.inputs])
	const update = (next: SavedRateCard) => {
		setSaved(next)
		saveRateCard(next)
	}
	const setInputs = (patch: Partial<SavedRateCard['inputs']>) => update({ ...saved, inputs: { ...saved.inputs, ...patch } })
	const toggle = (id: string) => update({ ...saved, picked: saved.picked.includes(id) ? saved.picked.filter(x => x !== id) : [...saved.picked, id] })

	return (
		<div className="space-y-5" data-testid="rate-card">
			<div className="card space-y-4 p-5">
				<div>
					<h2 className="headline text-xl">Rate card</h2>
					<p className="text-sm text-slate-600">What to charge a brand. Type your follower counts and pick your level, and you get a starting range for each kind of deal.</p>
				</div>
				<div className="grid gap-3 sm:grid-cols-5">
					{PLATFORMS.map(p => (
						<label key={p} className="text-xs text-slate-600">
							{PLATFORM_LABEL[p]} followers
							<input
								inputMode="numeric"
								className={`${sel} mt-1 w-full`}
								value={saved.inputs.followers[p] ?? ''}
								onChange={e => {
									const n = Number(e.target.value.replace(/[^\d]/g, ''))
									setInputs({ followers: { ...saved.inputs.followers, [p]: Number.isFinite(n) && n > 0 ? Math.min(n, 500_000_000) : undefined } })
								}}
								aria-label={`${PLATFORM_LABEL[p]} followers`}
							/>
						</label>
					))}
				</div>
				<div className="grid gap-3 sm:grid-cols-3">
					<label className="text-xs text-slate-600">
						Engagement rate (%)
						<input inputMode="decimal" className={`${sel} mt-1 w-full`} value={saved.inputs.engagementPercent} onChange={e => setInputs({ engagementPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })} aria-label="Engagement rate" />
					</label>
					<label className="text-xs text-slate-600">
						Market
						<select className={`${sel} mt-1 w-full`} value={saved.inputs.market} onChange={e => setInputs({ market: e.target.value as Market })}>
							<option value="local">Local (my town)</option>
							<option value="regional">Regional (my state)</option>
							<option value="national">National</option>
						</select>
					</label>
					<label className="text-xs text-slate-600">
						Level
						<select className={`${sel} mt-1 w-full`} value={saved.inputs.level} onChange={e => setInputs({ level: e.target.value as Level })}>
							<option value="youth">Youth or club</option>
							<option value="high_school">High school</option>
							<option value="college">College</option>
							<option value="pro">Pro</option>
						</select>
					</label>
				</div>
				<p className="text-xs text-slate-500">Engagement rate is the average likes, comments and shares on a post, divided by followers. {totalFollowers(saved.inputs.followers).toLocaleString('en-US')} followers in all.</p>
			</div>

			<div className="card p-5">
				<ul className="divide-y divide-slate-100">
					{lines.map(l => (
						<li key={l.id} className="flex items-start gap-3 py-3">
							<input type="checkbox" className="mt-1" checked={saved.picked.includes(l.id)} onChange={() => toggle(l.id)} aria-label={`Show ${l.label} on my media kit`} />
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-baseline justify-between gap-2">
									<span className="font-medium text-slate-900">{l.label}</span>
									<span className="font-semibold text-slate-900">
										{money(l.low)} to {money(l.high)} <span className="text-xs font-normal text-slate-500">{l.unit}</span>
									</span>
								</div>
								<p className="text-xs text-slate-500">{l.how}</p>
							</div>
						</li>
					))}
				</ul>
				<label className="mt-3 flex items-center gap-2 text-sm text-slate-800">
					<input type="checkbox" checked={saved.includeInMediaKit} onChange={e => update({ ...saved, includeInMediaKit: e.target.checked })} />
					Put the ticked rates on my media kit PDF {saved.picked.length === 0 ? '(the first five if none are ticked)' : ''}
				</label>
				<p className="mt-3 text-xs text-slate-500">{RATE_CARD_NOTE}</p>
			</div>
		</div>
	)
}
