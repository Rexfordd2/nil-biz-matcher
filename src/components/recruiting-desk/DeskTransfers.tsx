import { DeskSection, Field, Note } from './DeskParts'
import { formatIsoDate } from '../../recruiting/desk/dates'
import type { DeskProfile } from '../../recruiting/desk/types'
import {
	ELIGIBILITY_CLOCK_NOTE,
	FEDERAL_TRANSFER_BILL,
	OTHER_SPORTS_WINDOW_NOTE,
	TRANSFER_RULES_CHECKED_ON,
	TRANSFER_WINDOWS,
	eligibilityClock,
	transferWindowStatus,
	type EnrollmentTerm,
	type WindowStatus,
} from '../../recruiting/rules/transfer'

type Props = {
	profile: DeskProfile
	today: string
	onProfile: (patch: Partial<DeskProfile>) => void
}

function statusText(s: WindowStatus): string {
	switch (s.state) {
		case 'open':
			return `Open now · ${s.daysLeft} day${s.daysLeft === 1 ? '' : 's'} left`
		case 'soon':
			return `Opens in ${s.daysUntil} day${s.daysUntil === 1 ? '' : 's'}`
		case 'later':
			return `Opens in ${s.daysUntil} days`
		case 'closed':
			return 'Closed'
	}
}

export default function DeskTransfers({ profile, today, onProfile }: Props) {
	const thisYear = Number(today.slice(0, 4))
	const clock = profile.enrollStartYear ? eligibilityClock(profile.enrollStartYear, profile.enrollStartTerm, profile.seasonsUsed, today) : null
	const years: number[] = []
	for (let y = thisYear; y >= thisYear - 7; y--) years.push(y)

	return (
		<DeskSection
			id="desk-transfers"
			eyebrow="For current college athletes"
			title="Transfer windows and your eligibility clock"
			testId="desk-transfers"
		>
			<div className="space-y-2">
				{TRANSFER_WINDOWS.map(w => {
					const s = transferWindowStatus(w, today)
					return (
						<div key={w.id} className="rounded-lg border border-border bg-surface p-3">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<div className="font-serif text-base font-semibold">{w.label}</div>
								<span className={s.state === 'open' ? 'text-sm font-semibold text-brand-forest' : s.state === 'soon' ? 'text-sm font-semibold text-brand-oxblood' : 'text-sm text-slate-600'}>
									{statusText(s)}
								</span>
							</div>
							<div className="text-sm text-slate-700">
								{formatIsoDate(w.start)} – {formatIsoDate(w.end)} · {w.appliesTo}
							</div>
							<div className="text-xs text-slate-500">{w.note}</div>
						</div>
					)
				})}
				<Note>{OTHER_SPORTS_WINDOW_NOTE}</Note>
				<div className="rounded-lg border border-border bg-surface p-3 text-sm text-slate-700" data-testid="desk-federal-bill">
					<span className="badge mr-2 bg-brand-brass/15 text-brand-brassDeep ring-1 ring-brand-brass/40">Pending</span>
					{FEDERAL_TRANSFER_BILL.text}
				</div>
			</div>

			<div className="space-y-3">
				<div className="font-serif text-lg font-semibold">Eligibility clock</div>
				<p className="text-sm text-slate-700">{ELIGIBILITY_CLOCK_NOTE}</p>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<Field label="First full-time term: year" htmlFor="desk-enroll-year">
						<select
							id="desk-enroll-year"
							className="ui-input"
							value={profile.enrollStartYear ?? ''}
							onChange={e => onProfile({ enrollStartYear: e.target.value ? Number(e.target.value) : null })}
						>
							<option value="">Pick a year</option>
							{years.map(y => (
								<option key={y} value={y}>
									{y}
								</option>
							))}
						</select>
					</Field>
					<Field label="Term" htmlFor="desk-enroll-term">
						<select
							id="desk-enroll-term"
							className="ui-input"
							value={profile.enrollStartTerm}
							onChange={e => onProfile({ enrollStartTerm: e.target.value as EnrollmentTerm })}
						>
							<option value="fall">Fall</option>
							<option value="spring">Spring</option>
						</select>
					</Field>
					<Field label="Seasons of competition used" htmlFor="desk-seasons">
						<select id="desk-seasons" className="ui-input" value={profile.seasonsUsed} onChange={e => onProfile({ seasonsUsed: Number(e.target.value) })}>
							{[0, 1, 2, 3, 4].map(n => (
								<option key={n} value={n}>
									{n}
								</option>
							))}
						</select>
					</Field>
				</div>
				{clock && (
					<div className="rounded-lg border border-brand-brass/40 bg-mid/60 p-3 text-sm text-slate-800" data-testid="desk-eligibility-result">
						Your five-year window runs through the <strong>{clock.lastAcademicYear}</strong> academic year (until about {clock.endsAround}). That leaves{' '}
						<strong>
							{clock.yearsRemaining} academic year{clock.yearsRemaining === 1 ? '' : 's'}
						</strong>{' '}
						including this one, and up to{' '}
						<strong>
							{clock.seasonsRemaining} season{clock.seasonsRemaining === 1 ? '' : 's'}
						</strong>{' '}
						to play. Confirm with your compliance office.
					</div>
				)}
			</div>
			<p className="text-xs text-slate-500">Checked {formatIsoDate(TRANSFER_RULES_CHECKED_ON)} from published summaries. Windows and rules can change.</p>
		</DeskSection>
	)
}
