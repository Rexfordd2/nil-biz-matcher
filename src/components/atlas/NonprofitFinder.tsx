import { useState } from 'react'
import { NONPROFIT_FOCUS, US_STATES, formatEin, nonprofitProfileUrl, searchNonprofits, type NonprofitOrg } from '../../atlas/nonprofits'

function shortMoney(n?: number): string | null {
	if (!n || n <= 0) return null
	if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M a year`
	if (n >= 1_000) return `$${Math.round(n / 1_000)}K a year`
	return `$${n} a year`
}

/** Search every tax-exempt group in a town: the ones that fund sports, youth and schools first. */
export default function NonprofitFinder({ defaultState }: { defaultState?: string }) {
	const [state, setState] = useState(defaultState && US_STATES.includes(defaultState) ? defaultState : '')
	const [city, setCity] = useState('')
	const [name, setName] = useState('')
	const [focus, setFocus] = useState('sports')
	const [rows, setRows] = useState<NonprofitOrg[] | null>(null)
	const [busy, setBusy] = useState(false)

	async function run() {
		if (!state) return
		setBusy(true)
		setRows(await searchNonprofits({ state, city, name, focus }))
		setBusy(false)
	}

	const field = 'rounded-full border border-[#E3D8C3] bg-white px-3 py-2 text-sm'
	return (
		<div className="space-y-3 rounded-2xl bg-[#F6F1E6] p-4" data-testid="nonprofit-finder">
			<div>
				<p className="eyebrow">Nonprofits near you</p>
				<p className="mt-1 text-sm text-[#13203B]/75">From the IRS list of tax-exempt groups. Sports clubs, youth groups, community foundations and civic clubs often sponsor local athletes.</p>
			</div>
			<div className="grid gap-2 sm:grid-cols-4">
				<select className={field} value={state} onChange={e => setState(e.target.value)} aria-label="State">
					<option value="">State</option>
					{US_STATES.map(s => (
						<option key={s} value={s}>
							{s}
						</option>
					))}
				</select>
				<input className={field} value={city} onChange={e => setCity(e.target.value)} placeholder="City" aria-label="City" />
				<input className={field} value={name} onChange={e => setName(e.target.value)} placeholder="Name has (optional)" aria-label="Name has" />
				<select className={field} value={focus} onChange={e => setFocus(e.target.value)} aria-label="Focus">
					{NONPROFIT_FOCUS.map(f => (
						<option key={f.id} value={f.id}>
							{f.label}
						</option>
					))}
				</select>
			</div>
			<button type="button" className="btn-primary px-4 py-2 text-sm disabled:opacity-50" disabled={!state || busy} onClick={run}>
				{busy ? 'Searching…' : 'Search nonprofits'}
			</button>
			{rows && rows.length === 0 && <p className="text-sm text-[#13203B]/70">No groups matched. Try the whole state, or the All focus.</p>}
			{rows && rows.length > 0 && (
				<ul className="space-y-1.5">
					{rows.map(r => (
						<li key={r.ein}>
							<a href={nonprofitProfileUrl(r.ein)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-[#E3D8C3] bg-white px-3 py-2 hover:border-[#B08D57]">
								<span className="min-w-0">
									<span className="block truncate text-sm font-semibold text-[#13203B]">{r.name}</span>
									<span className="block text-xs text-[#13203B]/65">{[r.city, r.state, shortMoney(r.revenueAmount), `EIN ${formatEin(r.ein)}`].filter(Boolean).join(' · ')}</span>
								</span>
								<span className="text-[#8A6A3B]" aria-hidden>
									↗
								</span>
							</a>
						</li>
					))}
				</ul>
			)}
			<p className="text-xs text-[#13203B]/55">Each link opens the group's public tax filings, so you can see who runs it before you reach out.</p>
		</div>
	)
}
