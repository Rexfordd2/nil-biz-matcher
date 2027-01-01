import { useMemo, useState } from 'react'
import { PROSPECT_STAGES, MAX_PROSPECTS, cleanLink, cleanProspect, dueFollowUps, loadProspects, prospectsToCsv, saveProspects, type Prospect, type ProspectStage } from '../../business/prospectBoard'

const input = 'rounded-xl border border-[#E3D8C3] bg-white px-3 py-2 text-sm text-slate-900'

function todayIso(): string {
	const d = new Date()
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function downloadCsv(name: string, csv: string) {
	const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
	const a = document.createElement('a')
	a.href = url
	a.download = name
	document.body.appendChild(a)
	a.click()
	a.remove()
	setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type Props = {
	/** Who is using it changes the words: a coach or recruiter follows prospects, a manager follows clients. */
	mode: 'prospects' | 'clients'
}

/** A board of athletes to follow, with stages, notes and follow-up dates. Kept on this device. */
export default function ProspectBoard({ mode }: Props) {
	const [list, setList] = useState<Prospect[]>(() => loadProspects())
	const [draft, setDraft] = useState({ name: '', sport: '', position: '', gradYear: '', school: '', link: '' })
	const [filter, setFilter] = useState<ProspectStage | 'all'>('all')
	const [error, setError] = useState<string | null>(null)
	const today = todayIso()
	const due = useMemo(() => dueFollowUps(list, today), [list, today])
	const shown = filter === 'all' ? list : list.filter(p => p.stage === filter)
	const noun = mode === 'clients' ? 'client' : 'athlete'

	function commit(next: Prospect[]) {
		setList(next)
		saveProspects(next)
	}

	function add() {
		setError(null)
		if (list.length >= MAX_PROSPECTS) return setError(`The board holds up to ${MAX_PROSPECTS}. Remove some first.`)
		if (draft.link.trim() && !cleanLink(draft.link)) return setError('Use a full https link, like their NIL Roster share link.')
		const p = cleanProspect({ ...draft, gradYear: Number(draft.gradYear) || undefined, stage: 'watching', updatedAt: Date.now() })
		if (!p) return setError(`Add the ${noun}'s name.`)
		commit([p, ...list])
		setDraft({ name: '', sport: '', position: '', gradYear: '', school: '', link: '' })
	}

	// Typed text is kept as is while editing; it is cleaned when the board loads again.
	const patch = (id: string, change: Partial<Prospect>) => commit(list.map(p => (p.id === id ? { ...p, ...change, updatedAt: Date.now() } : p)))

	return (
		<div className="space-y-5" data-testid={`board-${mode}`}>
			<div className="card space-y-3 p-5">
				<div>
					<h2 className="headline text-xl">{mode === 'clients' ? 'Client board' : 'Prospect board'}</h2>
					<p className="text-sm text-slate-600">
						{mode === 'clients'
							? 'Every athlete you represent or advise, where each deal stands, and who needs a call next.'
							: 'Athletes you follow, where each one stands, and who to reach out to next. Paste an athlete\'s share link to keep their page one tap away.'}{' '}
						Saved on this device only.
					</p>
				</div>
				<div className="grid gap-2 sm:grid-cols-3">
					<input className={input} placeholder="Name" aria-label="Name" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} />
					<input className={input} placeholder="Sport" aria-label="Sport" value={draft.sport} onChange={e => setDraft({ ...draft, sport: e.target.value })} />
					<input className={input} placeholder="Position" aria-label="Position" value={draft.position} onChange={e => setDraft({ ...draft, position: e.target.value })} />
					<input className={input} placeholder="Grad year" inputMode="numeric" aria-label="Grad year" value={draft.gradYear} onChange={e => setDraft({ ...draft, gradYear: e.target.value.replace(/[^\d]/g, '').slice(0, 4) })} />
					<input className={input} placeholder="School or club" aria-label="School or club" value={draft.school} onChange={e => setDraft({ ...draft, school: e.target.value })} />
					<input className={input} placeholder="Share link (optional)" aria-label="Share link" value={draft.link} onChange={e => setDraft({ ...draft, link: e.target.value })} />
				</div>
				{error && <p className="text-sm text-[#7A1F2B]" role="alert">{error}</p>}
				<div className="flex flex-wrap gap-2">
					<button type="button" className="btn-primary px-4 py-2 text-sm" onClick={add}>
						Add {noun}
					</button>
					<button type="button" className="btn-secondary px-4 py-2 text-sm" disabled={!list.length} onClick={() => downloadCsv(`${mode}-${today}.csv`, prospectsToCsv(list))}>
						Download CSV
					</button>
				</div>
			</div>

			{due.length > 0 && (
				<div className="card border-[#B08D57]/40 bg-[#B08D57]/10 p-4" data-testid="board-due">
					<div className="text-sm font-semibold text-slate-900">{due.length} follow-up{due.length === 1 ? '' : 's'} due</div>
					<ul className="mt-1 text-sm text-slate-800">
						{due.slice(0, 6).map(p => (
							<li key={p.id}>
								{p.name}: {p.nextStep || 'Follow up'} ({p.nextDate})
							</li>
						))}
					</ul>
				</div>
			)}

			<div className="flex flex-wrap gap-1.5">
				{(['all', ...PROSPECT_STAGES.map(s => s.id)] as const).map(s => (
					<button key={s} type="button" onClick={() => setFilter(s)} className={`rounded-full px-3 py-1 text-xs font-medium ${filter === s ? 'bg-[#13203B] text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
						{s === 'all' ? `All ${list.length}` : `${PROSPECT_STAGES.find(x => x.id === s)!.label} ${list.filter(p => p.stage === s).length}`}
					</button>
				))}
			</div>

			<ul className="space-y-3">
				{shown.map(p => (
					<li key={p.id} className="card space-y-2 p-4">
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<div>
								<span className="font-semibold text-slate-900">{p.name}</span>
								<span className="text-sm text-slate-600"> {[p.sport, p.position, p.gradYear && `Class of ${p.gradYear}`, p.school].filter(Boolean).join(' · ')}</span>
							</div>
							{p.link && (
								<a href={p.link} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#13203B] underline">
									Open page
								</a>
							)}
						</div>
						<div className="grid gap-2 sm:grid-cols-4">
							<select className={input} value={p.stage} onChange={e => patch(p.id, { stage: e.target.value as ProspectStage })} aria-label="Stage">
								{PROSPECT_STAGES.map(s => (
									<option key={s.id} value={s.id}>{s.label}</option>
								))}
							</select>
							<select className={input} value={p.rating ?? ''} onChange={e => patch(p.id, { rating: Number(e.target.value) || undefined })} aria-label="Your rating">
								<option value="">No rating</option>
								{[5, 4, 3, 2, 1].map(n => (
									<option key={n} value={n}>{'★'.repeat(n)}</option>
								))}
							</select>
							<input className={input} placeholder="Next step" aria-label="Next step" value={p.nextStep || ''} onChange={e => patch(p.id, { nextStep: e.target.value.slice(0, 200) })} />
							<input className={input} type="date" aria-label="Next date" value={p.nextDate || ''} onChange={e => patch(p.id, { nextDate: e.target.value })} />
						</div>
						<textarea className={`${input} w-full`} rows={2} placeholder="Notes" aria-label="Notes" value={p.notes || ''} onChange={e => patch(p.id, { notes: e.target.value.slice(0, 2000) })} />
						<button type="button" className="text-xs text-[#7A1F2B] underline" onClick={() => commit(list.filter(x => x.id !== p.id))}>
							Remove
						</button>
					</li>
				))}
				{shown.length === 0 && <li className="text-sm text-slate-500">No {noun}s here yet.</li>}
			</ul>
			<p className="text-xs text-slate-500">For athletes under 18, reach out through a parent, guardian or their coach, and follow your association's contact rules.</p>
		</div>
	)
}
