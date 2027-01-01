import type { PortfolioReference } from '../../types'
import { newPostId } from '../../portfolio/media'

export const MAX_REFERENCES = 4

type Props = { value: PortfolioReference[]; onChange: (next: PortfolioReference[]) => void; minorsMode: boolean }

const input = 'w-full rounded-xl border border-[#E3D8C3] bg-white px-3 py-2 text-sm text-[#13203B]'

/** Quotes from coaches, trainers and teachers that back up the athlete's page. */
export default function PortfolioReferences({ value, onChange, minorsMode }: Props) {
	const refs = value.slice(0, MAX_REFERENCES)
	const update = (i: number, patch: Partial<PortfolioReference>) => onChange(refs.map((r, k) => (k === i ? { ...r, ...patch } : r)))
	return (
		<div className="space-y-4" data-testid="portfolio-references">
			<p className="text-sm text-[#13203B]/75">
				Add what a coach, trainer or teacher said about you. Recruiters and brands trust a page more when someone else vouches for the athlete. Ask them before you post their words.
				{minorsMode ? " Minors' mode is on, so only their role and school show, not their name." : ''}
			</p>
			{refs.map((r, i) => (
				<div key={r.id} className="space-y-2 rounded-2xl border border-[#E3D8C3] bg-white p-3">
					<div className="grid gap-2 sm:grid-cols-2">
						<input className={input} value={r.role} onChange={e => update(i, { role: e.target.value.slice(0, 60) })} placeholder="Their role, like Head coach" aria-label="Their role" />
						<input className={input} value={r.organization || ''} onChange={e => update(i, { organization: e.target.value.slice(0, 80) })} placeholder="School, club or gym" aria-label="School, club or gym" />
					</div>
					{!minorsMode && (
						<div className="grid gap-2 sm:grid-cols-2">
							<input className={input} value={r.name || ''} onChange={e => update(i, { name: e.target.value.slice(0, 80) })} placeholder="Their name (optional)" aria-label="Their name" />
							<label className="flex items-center gap-2 text-sm text-[#13203B]">
								<input type="checkbox" checked={Boolean(r.namePublic)} onChange={e => update(i, { namePublic: e.target.checked })} />
								They said I can show their name
							</label>
						</div>
					)}
					<textarea className={input} rows={3} value={r.quote} onChange={e => update(i, { quote: e.target.value.slice(0, 400) })} placeholder="What they said" aria-label="What they said" />
					<button type="button" onClick={() => onChange(refs.filter((_, k) => k !== i))} className="text-sm text-[#7A1F2B] underline">
						Remove
					</button>
				</div>
			))}
			{refs.length < MAX_REFERENCES && (
				<button type="button" className="btn-secondary px-4 py-2 text-sm" onClick={() => onChange([...refs, { id: newPostId(), role: '', quote: '' }])}>
					Add a reference
				</button>
			)}
			<p className="text-xs text-[#13203B]/50">
				{refs.length} of {MAX_REFERENCES}. A reference shows once it has a role and a quote.
			</p>
		</div>
	)
}
