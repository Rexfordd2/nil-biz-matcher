import { useState, type ReactNode } from 'react'
import Button from '../ui/Button'
import { Caution, DeskSection, Field, Note, toNumber } from './DeskParts'
import {
	HOUSE_SETTLEMENT_NOTE,
	OFFER_GENERAL_WARNINGS,
	downloadCsv,
	emptyOfferInput,
	formatUsd,
	offerValue,
	offerWarnings,
	offersToCsv,
	rosterLabel,
} from '../../recruiting/desk/offers'
import type { Offer, OfferInput, YesNoUnknown } from '../../recruiting/desk/types'

type Props = {
	offers: Offer[]
	compareIds: string[]
	defaultSport: string
	today: string
	onAdd: (input: OfferInput) => void
	onUpdate: (id: string, input: OfferInput) => void
	onRemove: (id: string) => void
	onToggleCompare: (id: string) => void
}

type Draft = Record<
	'school' | 'sport' | 'scholarshipPercent' | 'costOfAttendance' | 'revenueSharePerYear' | 'revenueShareYears' | 'nilEstimatePerYear' | 'contractYears' | 'buyoutTerms' | 'notes',
	string
> & { division: Offer['division']; rosterSpotGuaranteed: YesNoUnknown }

function toDraft(input: OfferInput): Draft {
	const n = (v: number) => (v ? String(v) : '')
	return {
		school: input.school,
		sport: input.sport,
		division: input.division,
		scholarshipPercent: n(input.scholarshipPercent),
		costOfAttendance: n(input.costOfAttendance),
		revenueSharePerYear: n(input.revenueSharePerYear),
		revenueShareYears: n(input.revenueShareYears),
		nilEstimatePerYear: n(input.nilEstimatePerYear),
		rosterSpotGuaranteed: input.rosterSpotGuaranteed,
		contractYears: n(input.contractYears),
		buyoutTerms: input.buyoutTerms,
		notes: input.notes,
	}
}

function fromDraft(d: Draft): OfferInput {
	return {
		school: d.school.trim(),
		sport: d.sport.trim(),
		division: d.division,
		scholarshipPercent: toNumber(d.scholarshipPercent),
		costOfAttendance: toNumber(d.costOfAttendance),
		revenueSharePerYear: toNumber(d.revenueSharePerYear),
		revenueShareYears: toNumber(d.revenueShareYears),
		nilEstimatePerYear: toNumber(d.nilEstimatePerYear),
		rosterSpotGuaranteed: d.rosterSpotGuaranteed,
		contractYears: toNumber(d.contractYears),
		buyoutTerms: d.buyoutTerms.trim(),
		notes: d.notes.trim(),
	}
}

const DIVISION_OPTIONS: Array<{ id: Offer['division']; label: string }> = [
	{ id: 'D1', label: 'NCAA Division I' },
	{ id: 'D2', label: 'NCAA Division II' },
	{ id: 'D3', label: 'NCAA Division III' },
	{ id: 'NAIA', label: 'NAIA' },
	{ id: 'JUCO', label: 'Junior college' },
	{ id: 'Other', label: 'Other' },
]

export function OfferComparisonTable({ offers }: { offers: Offer[] }) {
	if (offers.length === 0) return null
	const values = offers.map(o => ({ o, v: offerValue(o) }))
	const row = (label: string, render: (x: (typeof values)[number]) => ReactNode, strong = false) => (
		<tr className="border-t border-border">
			<th scope="row" className="sticky left-0 bg-surface px-3 py-2 text-left text-xs font-semibold text-slate-600">
				{label}
			</th>
			{values.map(x => (
				<td key={x.o.id} className={strong ? 'px-3 py-2 font-semibold text-slate-900' : 'px-3 py-2 text-slate-700'}>
					{render(x)}
				</td>
			))}
		</tr>
	)
	return (
		<div className="overflow-x-auto rounded-lg border border-border" data-testid="desk-offer-compare">
			<table className="w-full min-w-[30rem] text-sm">
				<thead className="bg-mid/70">
					<tr>
						<th scope="col" className="sticky left-0 bg-mid px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-widest text-brand-brassDeep">
							Offer
						</th>
						{values.map(({ o }) => (
							<th key={o.id} scope="col" className="px-3 py-2 text-left font-serif text-base font-semibold text-slate-900">
								{o.school || 'Unnamed school'}
								<div className="text-xs font-normal text-slate-500">{[o.division, o.sport].filter(Boolean).join(' · ')}</div>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{row('Scholarship', ({ o, v }) => `${o.scholarshipPercent}% of ${formatUsd(o.costOfAttendance)} = ${formatUsd(v.aidPerYear)}/yr`)}
					{row('Revenue share', ({ o }) => (o.revenueSharePerYear ? `${formatUsd(o.revenueSharePerYear)}/yr × ${o.revenueShareYears || 0} yr` : '—'))}
					{row('NIL estimate', ({ o }) => (o.nilEstimatePerYear ? `${formatUsd(o.nilEstimatePerYear)}/yr (estimate)` : '—'))}
					{row('Roster spot', ({ o }) => rosterLabel(o.rosterSpotGuaranteed))}
					{row('Agreement length', ({ o }) => (o.contractYears ? `${o.contractYears} yr` : 'Not set'))}
					{row('Buyout / repayment', ({ o }) => o.buyoutTerms || 'None noted')}
					{row('Year 1: promised', ({ v }) => formatUsd(v.firstYear.promised))}
					{row('Year 1: estimated', ({ v }) => formatUsd(v.firstYear.estimated))}
					{row('Total promised', ({ v }) => formatUsd(v.totalPromised), true)}
					{row('Total estimated', ({ v }) => formatUsd(v.totalEstimated))}
					{row('Total value', ({ v }) => `${formatUsd(v.total)} over ${v.years} yr`, true)}
					{row('Promised share', ({ v }) => (v.total > 0 ? `${Math.round(v.promisedShare * 100)}%` : '—'))}
				</tbody>
			</table>
		</div>
	)
}

export default function DeskOffers({ offers, compareIds, defaultSport, today, onAdd, onUpdate, onRemove, onToggleCompare }: Props) {
	const [editingId, setEditingId] = useState<string | null>(null)
	const [draft, setDraft] = useState<Draft>(() => toDraft(emptyOfferInput(defaultSport)))
	const [formOpen, setFormOpen] = useState(false)
	const [formError, setFormError] = useState<string | null>(null)

	const compared = compareIds.map(id => offers.find(o => o.id === id)).filter((o): o is Offer => !!o)

	function set<K extends keyof Draft>(key: K, value: Draft[K]) {
		setDraft(d => ({ ...d, [key]: value }))
	}

	function startNew() {
		setEditingId(null)
		setDraft(toDraft(emptyOfferInput(defaultSport)))
		setFormError(null)
		setFormOpen(true)
	}

	function startEdit(o: Offer) {
		setEditingId(o.id)
		setDraft(toDraft(o))
		setFormError(null)
		setFormOpen(true)
	}

	function submit() {
		const input = fromDraft(draft)
		if (!input.school) {
			setFormError('Add the school name.')
			return
		}
		if (editingId) onUpdate(editingId, input)
		else onAdd(input)
		setFormOpen(false)
		setEditingId(null)
	}

	const id = (k: string) => `offer-${k}`
	const preview = offerValue(fromDraft(draft))

	return (
		<DeskSection
			id="desk-offers"
			eyebrow="Offers"
			title="Offer comparison"
			testId="desk-offers"
			intro={<p>{HOUSE_SETTLEMENT_NOTE}</p>}
			actions={
				<>
					<Button variant="secondary" onClick={startNew} data-testid="desk-add-offer">
						Add an offer
					</Button>
					<Button
						variant="ghost"
						disabled={offers.length === 0}
						onClick={() => downloadCsv(`recruiting-offers-${today}.csv`, offersToCsv(offers))}
						data-testid="desk-download-csv"
					>
						Download CSV
					</Button>
				</>
			}
		>
			<Caution testId="desk-offer-warnings">
				<ul className="list-disc space-y-1 pl-5">
					{OFFER_GENERAL_WARNINGS.map(w => (
						<li key={w}>{w}</li>
					))}
				</ul>
			</Caution>

			{formOpen && (
				<form
					className="space-y-3 rounded-lg border border-border bg-background/60 p-3 sm:p-4"
					data-testid="desk-offer-form"
					onSubmit={e => {
						e.preventDefault()
						submit()
					}}
				>
					<div className="font-serif text-lg font-semibold">{editingId ? 'Edit offer' : 'New offer'}</div>
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<Field label="School" htmlFor={id('school')}>
							<input id={id('school')} className="ui-input" value={draft.school} onChange={e => set('school', e.target.value)} autoComplete="off" />
						</Field>
						<Field label="Division" htmlFor={id('division')}>
							<select id={id('division')} className="ui-input" value={draft.division} onChange={e => set('division', e.target.value as Offer['division'])}>
								{DIVISION_OPTIONS.map(d => (
									<option key={d.id} value={d.id}>
										{d.label}
									</option>
								))}
							</select>
						</Field>
						<Field label="Sport" htmlFor={id('sport')}>
							<input id={id('sport')} className="ui-input" value={draft.sport} onChange={e => set('sport', e.target.value)} autoComplete="off" />
						</Field>
						<Field label="Roster spot guaranteed?" htmlFor={id('roster')}>
							<select id={id('roster')} className="ui-input" value={draft.rosterSpotGuaranteed} onChange={e => set('rosterSpotGuaranteed', e.target.value as YesNoUnknown)}>
								<option value="unknown">Not confirmed</option>
								<option value="yes">Yes, in writing</option>
								<option value="no">No</option>
							</select>
						</Field>
						<Field label="Scholarship (% of cost of attendance)" htmlFor={id('pct')}>
							<input id={id('pct')} className="ui-input" inputMode="decimal" value={draft.scholarshipPercent} onChange={e => set('scholarshipPercent', e.target.value)} placeholder="e.g. 50" />
						</Field>
						<Field label="Cost of attendance per year ($)" htmlFor={id('coa')} hint="The school's published yearly cost.">
							<input id={id('coa')} className="ui-input" inputMode="decimal" value={draft.costOfAttendance} onChange={e => set('costOfAttendance', e.target.value)} placeholder="e.g. 52000" />
						</Field>
						<Field label="Revenue share per year ($)" htmlFor={id('rs')}>
							<input id={id('rs')} className="ui-input" inputMode="decimal" value={draft.revenueSharePerYear} onChange={e => set('revenueSharePerYear', e.target.value)} />
						</Field>
						<Field label="Revenue share years" htmlFor={id('rsy')}>
							<input id={id('rsy')} className="ui-input" inputMode="numeric" value={draft.revenueShareYears} onChange={e => set('revenueShareYears', e.target.value)} />
						</Field>
						<Field label="NIL / third-party estimate per year ($)" htmlFor={id('nil')} hint="Not guaranteed. Your own estimate.">
							<input id={id('nil')} className="ui-input" inputMode="decimal" value={draft.nilEstimatePerYear} onChange={e => set('nilEstimatePerYear', e.target.value)} />
						</Field>
						<Field label="Agreement length (years)" htmlFor={id('years')}>
							<input id={id('years')} className="ui-input" inputMode="numeric" value={draft.contractYears} onChange={e => set('contractYears', e.target.value)} />
						</Field>
						<Field label="Buyout or repayment terms" htmlFor={id('buyout')} className="sm:col-span-2">
							<textarea id={id('buyout')} className="ui-input min-h-[64px]" value={draft.buyoutTerms} onChange={e => set('buyoutTerms', e.target.value)} placeholder="What you would owe if you leave early, if anything" />
						</Field>
						<Field label="Notes" htmlFor={id('notes')} className="sm:col-span-2">
							<textarea id={id('notes')} className="ui-input min-h-[64px]" value={draft.notes} onChange={e => set('notes', e.target.value)} />
						</Field>
					</div>
					<p className="text-sm text-slate-700">
						Year 1: <strong>{formatUsd(preview.firstYear.promised)}</strong> promised + {formatUsd(preview.firstYear.estimated)} estimated · Total{' '}
						<strong>{formatUsd(preview.total)}</strong> over {preview.years} yr
					</p>
					{formError && <p className="text-sm text-brand-oxblood">{formError}</p>}
					<div className="flex flex-wrap justify-end gap-2">
						<Button variant="ghost" onClick={() => setFormOpen(false)}>
							Cancel
						</Button>
						<Button type="submit">{editingId ? 'Save offer' : 'Add offer'}</Button>
					</div>
				</form>
			)}

			{offers.length === 0 ? (
				<p className="text-sm text-slate-600">No offers yet. Add each one as it comes in, even verbal ones, so you can compare them side by side.</p>
			) : (
				<ul className="space-y-2" data-testid="desk-offer-list">
					{offers.map(o => {
						const v = offerValue(o)
						const warnings = offerWarnings(o)
						const inCompare = compareIds.includes(o.id)
						return (
							<li key={o.id} className="rounded-lg border border-border bg-surface p-3">
								<div className="flex flex-wrap items-start justify-between gap-2">
									<div className="min-w-0">
										<div className="font-serif text-base font-semibold text-slate-900">{o.school}</div>
										<div className="text-xs text-slate-500">{[o.division, o.sport].filter(Boolean).join(' · ')}</div>
										<div className="mt-1 text-sm text-slate-700">
											{formatUsd(v.totalPromised)} promised · {formatUsd(v.totalEstimated)} estimated · {v.years} yr
										</div>
									</div>
									<div className="flex flex-wrap items-center gap-1">
										<label className="flex min-h-10 items-center gap-2 px-2 text-sm font-normal text-slate-700">
											<input type="checkbox" checked={inCompare} disabled={!inCompare && compareIds.length >= 4} onChange={() => onToggleCompare(o.id)} />
											Compare
										</label>
										<Button variant="ghost" onClick={() => startEdit(o)}>
											Edit
										</Button>
										<Button
											variant="ghost"
											onClick={() => {
												if (typeof window === 'undefined' || window.confirm(`Remove the ${o.school} offer from this device?`)) onRemove(o.id)
											}}
										>
											Remove
										</Button>
									</div>
								</div>
								{warnings.length > 0 && (
									<ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-brand-oxblood">
										{warnings.map(w => (
											<li key={w}>{w}</li>
										))}
									</ul>
								)}
							</li>
						)
					})}
				</ul>
			)}

			{compared.length >= 2 ? (
				<OfferComparisonTable offers={compared} />
			) : offers.length > 0 ? (
				<Note>Tick “Compare” on two to four offers to see them side by side.</Note>
			) : null}
			<p className="text-xs text-slate-500">
				“Promised” is what the school’s agreement says (aid and revenue share). “Estimated” is third-party NIL, which no school guarantees. Totals add the years up with no raises or
				taxes.
			</p>
		</DeskSection>
	)
}
