import { useState } from 'react'
import Button from '../ui/Button'
import { Caution, DeskSection, Field, Note } from './DeskParts'
import { formatIsoDate, isIsoDate } from '../../recruiting/desk/dates'
import { DEFAULT_VISIT_QUESTIONS, OFFICIAL_VISIT_RULE, duplicateOfficialVisits, sortVisits } from '../../recruiting/desk/visits'
import type { Visit, VisitInput, VisitKind } from '../../recruiting/desk/types'

type Props = {
	visits: Visit[]
	onAdd: (input: VisitInput) => void
	onUpdate: (id: string, input: VisitInput) => void
	onRemove: (id: string) => void
}

function emptyVisit(): VisitInput {
	return { school: '', kind: 'unofficial', date: '', whoGoing: '', questions: DEFAULT_VISIT_QUESTIONS, learned: '' }
}

export default function DeskVisits({ visits, onAdd, onUpdate, onRemove }: Props) {
	const [editingId, setEditingId] = useState<string | null>(null)
	const [draft, setDraft] = useState<VisitInput>(emptyVisit)
	const [open, setOpen] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const dupes = duplicateOfficialVisits(visits)
	const sorted = sortVisits(visits)

	function set<K extends keyof VisitInput>(k: K, v: VisitInput[K]) {
		setDraft(d => ({ ...d, [k]: v }))
	}

	function submit() {
		const input = { ...draft, school: draft.school.trim() }
		if (!input.school) {
			setError('Add the school name.')
			return
		}
		if (input.date && !isIsoDate(input.date)) {
			setError('Pick a valid date or leave it blank.')
			return
		}
		if (editingId) onUpdate(editingId, input)
		else onAdd(input)
		setOpen(false)
		setEditingId(null)
	}

	const id = (k: string) => `visit-${k}`

	return (
		<DeskSection
			id="desk-visits"
			eyebrow="Visits"
			title="Visit planner"
			testId="desk-visits"
			intro={<p>{OFFICIAL_VISIT_RULE} Official visits are paid for by the school; unofficial visits are paid for by you and your family.</p>}
			actions={
				<Button
					variant="secondary"
					data-testid="desk-add-visit"
					onClick={() => {
						setEditingId(null)
						setDraft(emptyVisit())
						setError(null)
						setOpen(true)
					}}
				>
					Plan a visit
				</Button>
			}
		>
			{dupes.length > 0 && (
				<Caution testId="desk-visit-duplicate-warning">
					More than one official visit logged for {dupes.join(', ')}. Division I allows one official visit per school.
				</Caution>
			)}

			{open && (
				<form
					className="space-y-3 rounded-lg border border-border bg-background/60 p-3 sm:p-4"
					data-testid="desk-visit-form"
					onSubmit={e => {
						e.preventDefault()
						submit()
					}}
				>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Field label="School" htmlFor={id('school')}>
							<input id={id('school')} className="ui-input" value={draft.school} onChange={e => set('school', e.target.value)} autoComplete="off" />
						</Field>
						<Field label="Type of visit" htmlFor={id('kind')}>
							<select id={id('kind')} className="ui-input" value={draft.kind} onChange={e => set('kind', e.target.value as VisitKind)}>
								<option value="unofficial">Unofficial (you pay)</option>
								<option value="official">Official (school pays)</option>
							</select>
						</Field>
						<Field label="Date" htmlFor={id('date')}>
							<input id={id('date')} type="date" className="ui-input" value={draft.date} onChange={e => set('date', e.target.value)} />
						</Field>
						<Field label="Who's going" htmlFor={id('who')} hint="For example: me and a parent.">
							<input id={id('who')} className="ui-input" value={draft.whoGoing} onChange={e => set('whoGoing', e.target.value)} autoComplete="off" />
						</Field>
						<Field label="Questions to ask" htmlFor={id('questions')} className="sm:col-span-2">
							<textarea id={id('questions')} className="ui-input min-h-[120px]" value={draft.questions} onChange={e => set('questions', e.target.value)} />
						</Field>
						<Field label="What you learned" htmlFor={id('learned')} className="sm:col-span-2">
							<textarea id={id('learned')} className="ui-input min-h-[80px]" value={draft.learned} onChange={e => set('learned', e.target.value)} placeholder="Fill this in after the visit" />
						</Field>
					</div>
					{error && <p className="text-sm text-brand-oxblood">{error}</p>}
					<div className="flex flex-wrap justify-end gap-2">
						<Button variant="ghost" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button type="submit">{editingId ? 'Save visit' : 'Add visit'}</Button>
					</div>
				</form>
			)}

			{sorted.length === 0 ? (
				<p className="text-sm text-slate-600">No visits planned yet.</p>
			) : (
				<ol className="space-y-2" data-testid="desk-visit-list">
					{sorted.map(v => (
						<li key={v.id} className="rounded-lg border border-border bg-surface p-3">
							<div className="flex flex-wrap items-start justify-between gap-2">
								<div className="min-w-0">
									<div className="font-serif text-base font-semibold">{v.school}</div>
									<div className="text-xs text-slate-500">
										{v.kind === 'official' ? 'Official visit' : 'Unofficial visit'} · {isIsoDate(v.date) ? formatIsoDate(v.date) : 'Date not set'}
										{v.whoGoing ? ` · ${v.whoGoing}` : ''}
									</div>
								</div>
								<div className="flex gap-1">
									<Button
										variant="ghost"
										onClick={() => {
											setEditingId(v.id)
											setDraft({ school: v.school, kind: v.kind, date: v.date, whoGoing: v.whoGoing, questions: v.questions, learned: v.learned })
											setError(null)
											setOpen(true)
										}}
									>
										Edit
									</Button>
									<Button
										variant="ghost"
										onClick={() => {
											if (typeof window === 'undefined' || window.confirm(`Remove the ${v.school} visit from this device?`)) onRemove(v.id)
										}}
									>
										Remove
									</Button>
								</div>
							</div>
							{v.learned && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{v.learned}</p>}
						</li>
					))}
				</ol>
			)}
			<Note>Bring your questions on paper or your phone, and write down what you learned the same day while it is fresh.</Note>
		</DeskSection>
	)
}
