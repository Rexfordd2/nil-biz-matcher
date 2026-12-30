/**
 * Recruiting Desk: offer comparison, contact calendar, visit planner, commitment
 * checklist, transfer alerts and a printable recruiting plan.
 *
 * Everything is kept on this device (localStorage) for now, through
 * src/recruiting/desk/storage.ts, so cloud sync can be added later.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import Button from '../ui/Button'
import { Caution, DeskSection, Field, Note } from './DeskParts'
import DeskOffers from './DeskOffers'
import DeskVisits from './DeskVisits'
import DeskChecklist from './DeskChecklist'
import DeskTransfers from './DeskTransfers'
import RecruitingPlanPrint from './RecruitingPlanPrint'
import type { AthleteProfile } from '../../types'
import type { DeskProfile, DeskStage, DeskStore } from '../../recruiting/desk/types'
import { clearDeskStore, deskOps, emptyDeskStore, loadDeskStore, saveDeskStore } from '../../recruiting/desk/storage'
import { contactLine, divisionLabel } from '../../recruiting/desk/contact'
import { formatIsoDate, todayIso } from '../../recruiting/desk/dates'
import { buildRecruitingPlan } from '../../recruiting/desk/plan'
import { getAllContacts } from '../../recruiting/v2/storage'
import type { RecruitingV2Contact } from '../../recruiting/v2/types'
import {
	DIVISIONS,
	PERIOD_GUIDANCE,
	RULES_CHECKED_ON,
	RULES_SOURCE_NOTE,
	RULE_SPORTS,
	findContactRule,
	lookupContactDate,
	ruleSportFromName,
	type Division,
	type RuleSport,
} from '../../recruiting/rules/calendar'
import { activeTransferAlerts } from '../../recruiting/rules/transfer'

type Props = {
	athlete: AthleteProfile | null
	/** Injected for tests. */
	today?: string
	/** Injected for tests; defaults to this device's saved desk. */
	initialStore?: DeskStore
	initialShortlist?: RecruitingV2Contact[]
}

const SECTIONS: Array<{ id: string; label: string }> = [
	{ id: 'desk-details', label: 'Details' },
	{ id: 'desk-calendar', label: 'Calendar' },
	{ id: 'desk-offers', label: 'Offers' },
	{ id: 'desk-visits', label: 'Visits' },
	{ id: 'desk-checklist', label: 'Checklist' },
	{ id: 'desk-transfers', label: 'Transfers' },
	{ id: 'desk-plan', label: 'Print plan' },
]

function scrollToSection(id: string) {
	if (typeof document === 'undefined') return
	document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function RecruitingDesk({ athlete, today: todayProp, initialStore, initialShortlist }: Props) {
	const today = todayProp ?? todayIso()
	const [store, setStore] = useState<DeskStore>(() => initialStore ?? loadDeskStore())
	const [shortlist, setShortlist] = useState<RecruitingV2Contact[]>(() => initialShortlist ?? [])
	const printRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		if (!initialShortlist) setShortlist(getAllContacts())
	}, [initialShortlist])

	const update = useCallback((fn: (s: DeskStore) => DeskStore) => {
		setStore(prev => {
			const next = fn(prev)
			saveDeskStore(next)
			return next
		})
	}, [])

	const profileSportName = athlete?.sports?.[0]?.sportName ?? ''
	const suggestedSport = useMemo(() => ruleSportFromName(profileSportName), [profileSportName])
	const profile = store.profile
	const effectiveProfile: DeskProfile = useMemo(() => (profile.sport ? profile : { ...profile, sport: suggestedSport }), [profile, suggestedSport])
	const stage: DeskStage | null = profile.stage ?? (athlete?.schoolLevel === 'College' ? 'college' : athlete?.schoolLevel === 'High School' ? 'high_school' : null)

	const setProfile = (patch: Partial<DeskProfile>) => update(s => deskOps.setProfile(s, patch))

	const line = contactLine(effectiveProfile, today)
	const alerts = stage === 'high_school' ? [] : activeTransferAlerts(today)

	const plan = useMemo(
		() =>
			buildRecruitingPlan({
				store: { ...store, profile: { ...effectiveProfile, stage } },
				athleteName: athlete?.name,
				profileSportName,
				shortlist,
				today,
			}),
		[store, effectiveProfile, stage, athlete?.name, profileSportName, shortlist, today]
	)

	const handlePrint = useReactToPrint({
		contentRef: printRef,
		documentTitle: `${plan.athleteName} - Recruiting plan`,
	})

	const thisYear = Number(today.slice(0, 4))
	const gradYears: number[] = []
	for (let y = thisYear; y <= thisYear + 6; y++) gradYears.push(y)

	const sportForTable: RuleSport = effectiveProfile.sport ?? 'other'

	return (
		<div className="space-y-5" data-testid="recruiting-desk">
			<div className="space-y-2">
				<h2 className="font-serif text-2xl font-semibold text-slate-900">Recruiting Desk</h2>
				<p className="text-sm text-slate-700">Compare offers, know when coaches can reply, plan visits and print one plan your family can read.</p>
				<Note testId="desk-device-only-note">
					Saved on this device only for now. Nothing here is sent to coaches or shared. Money figures are your own private notes.
				</Note>
				{stage !== 'college' && (
					<Caution>Under 18? Have a parent or guardian look over any offer or agreement with you before you sign anything.</Caution>
				)}
			</div>

			{alerts.length > 0 && (
				<div className="rounded-xl border border-brand-oxblood/40 bg-brand-oxblood/5 p-4" role="status" data-testid="desk-transfer-banner">
					<div className="eyebrow text-brand-oxblood">Transfer window</div>
					{alerts.map(a => (
						<p key={a.window.id} className="mt-1 font-serif text-base text-slate-900">
							{a.message}
						</p>
					))}
					<p className="mt-1 text-xs text-slate-600">For current college athletes. Talk to your compliance office before you enter the portal.</p>
				</div>
			)}

			<nav className="no-print -mx-1 overflow-x-auto" aria-label="Recruiting Desk sections">
				<div className="flex min-w-max gap-1 px-1">
					{SECTIONS.map(s => (
						<button key={s.id} type="button" className="btn btn-ghost min-h-9 px-3 py-1 text-xs" onClick={() => scrollToSection(s.id)}>
							{s.label}
						</button>
					))}
				</div>
			</nav>

			<DeskSection id="desk-details" eyebrow="Your details" title="Where you are in recruiting" testId="desk-details">
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
					<Field label="I am a" htmlFor="desk-stage">
						<select
							id="desk-stage"
							className="ui-input"
							value={stage ?? ''}
							onChange={e => setProfile({ stage: (e.target.value || null) as DeskStage | null })}
						>
							<option value="">Choose one</option>
							<option value="high_school">High school recruit</option>
							<option value="college">Current college athlete</option>
						</select>
					</Field>
					<Field label="High school grad year" htmlFor="desk-grad-year">
						<select
							id="desk-grad-year"
							className="ui-input"
							value={profile.gradYear ?? ''}
							onChange={e => setProfile({ gradYear: e.target.value ? Number(e.target.value) : null })}
						>
							<option value="">Pick a year</option>
							{gradYears.map(y => (
								<option key={y} value={y}>
									Class of {y}
								</option>
							))}
						</select>
					</Field>
					<Field label="Sport" htmlFor="desk-sport" hint={!profile.sport && suggestedSport ? 'Picked from your Athlete Passport.' : undefined}>
						<select
							id="desk-sport"
							className="ui-input"
							value={effectiveProfile.sport ?? ''}
							onChange={e => setProfile({ sport: (e.target.value || null) as RuleSport | null })}
						>
							<option value="">Pick a sport</option>
							{RULE_SPORTS.map(s => (
								<option key={s.id} value={s.id}>
									{s.label}
								</option>
							))}
						</select>
					</Field>
					<Field label="Level you are aiming for" htmlFor="desk-division">
						<select
							id="desk-division"
							className="ui-input"
							value={profile.targetDivision}
							onChange={e => setProfile({ targetDivision: e.target.value as Division })}
						>
							{DIVISIONS.map(d => (
								<option key={d.id} value={d.id}>
									{d.label}
								</option>
							))}
						</select>
					</Field>
				</div>
				<div
					className={
						line.kind === 'date' && !line.reached
							? 'rounded-lg border border-brand-brass/60 bg-mid/60 p-3'
							: 'rounded-lg border border-brand-forest/30 bg-brand-forest/5 p-3'
					}
					data-testid="desk-contact-line"
				>
					<p className="font-serif text-lg text-slate-900">{line.text}</p>
					{line.kind === 'date' && line.reached && <p className="text-sm text-brand-forest">That date has passed, so coaches can reply now.</p>}
					<p className="mt-1 text-xs text-slate-600">You can email coaches any time. Verify the date on the NCAA site or with your coach.</p>
				</div>
			</DeskSection>

			<DeskSection
				id="desk-calendar"
				eyebrow="Contact calendar"
				title="When coaches can first contact you"
				testId="desk-calendar"
				intro={<p>{RULES_SOURCE_NOTE}</p>}
			>
				<div className="overflow-x-auto rounded-lg border border-border">
					<table className="w-full min-w-[22rem] text-sm">
						<thead className="bg-mid/70">
							<tr>
								<th scope="col" className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-widest text-brand-brassDeep">
									Level
								</th>
								<th scope="col" className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-widest text-brand-brassDeep">
									First contact
								</th>
								<th scope="col" className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-widest text-brand-brassDeep">
									Rule (verify)
								</th>
							</tr>
						</thead>
						<tbody>
							{DIVISIONS.map(d => {
								const found = lookupContactDate(d.id, sportForTable, profile.gradYear)
								const rule = findContactRule(d.id, sportForTable)
								return (
									<tr key={d.id} className="border-t border-border align-top">
										<th scope="row" className="px-3 py-2 text-left font-semibold text-slate-900">
											{divisionLabel(d.id)}
										</th>
										<td className="whitespace-nowrap px-3 py-2 text-slate-800">
											{found ? (found.date ? formatIsoDate(found.date) : 'Any time') : 'Add grad year'}
										</td>
										<td className="px-3 py-2 text-slate-700">
											{rule?.summary}
											<div className="text-xs text-slate-500">Verify on the NCAA site or with your coach.</div>
										</td>
									</tr>
								)
							})}
						</tbody>
					</table>
				</div>
				<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
					{PERIOD_GUIDANCE.map(p => (
						<div key={p.name} className="rounded-lg border border-border bg-surface p-3">
							<div className="font-serif font-semibold">{p.name}</div>
							<p className="text-sm text-slate-700">{p.text}</p>
						</div>
					))}
				</div>
				<p className="text-xs text-slate-500">
					Dead and quiet period dates change each year by sport, so ask your coach or check the NCAA recruiting calendar for your sport. Rules checked{' '}
					{formatIsoDate(RULES_CHECKED_ON)}.
				</p>
			</DeskSection>

			<DeskOffers
				offers={store.offers}
				compareIds={store.compareIds}
				defaultSport={profileSportName}
				today={today}
				onAdd={input => update(s => deskOps.addOffer(s, input))}
				onUpdate={(id, input) => update(s => deskOps.updateOffer(s, id, input))}
				onRemove={id => update(s => deskOps.removeOffer(s, id))}
				onToggleCompare={id => update(s => deskOps.toggleCompare(s, id))}
			/>

			<DeskVisits
				visits={store.visits}
				onAdd={input => update(s => deskOps.addVisit(s, input))}
				onUpdate={(id, input) => update(s => deskOps.updateVisit(s, id, input))}
				onRemove={id => update(s => deskOps.removeVisit(s, id))}
			/>

			<DeskChecklist checked={store.checklist} onToggle={(id, checked) => update(s => deskOps.setChecklistItem(s, id, checked))} />

			<DeskTransfers profile={profile} today={today} onProfile={setProfile} />

			<DeskSection
				id="desk-plan"
				eyebrow="Take it with you"
				title="Recruiting plan"
				testId="desk-plan"
				intro={<p>One or two printed pages for you and your family: your contact date, shortlisted programs, visits, offers and checklist.</p>}
				actions={
					<Button onClick={() => handlePrint()} data-testid="desk-print-plan">
						Print plan
					</Button>
				}
			>
				<p className="text-xs text-slate-500">Opens the print dialog. Choose “Save as PDF” to keep a copy. Shortlisted programs come from the stars in Program search.</p>
				<details className="rounded-lg border border-border bg-background/60">
					<summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-slate-800">Preview the plan</summary>
					<div className="overflow-x-auto border-t border-border">
						<RecruitingPlanPrint ref={printRef} plan={plan} />
					</div>
				</details>
			</DeskSection>

			<div className="flex justify-end">
				<Button
					variant="ghost"
					className="text-xs text-brand-oxblood"
					data-testid="desk-clear-data"
					onClick={() => {
						if (typeof window !== 'undefined' && !window.confirm('Clear your Recruiting Desk from this device? Offers, visits and checklist will be removed.')) return
						clearDeskStore()
						setStore(emptyDeskStore())
					}}
				>
					Clear desk data on this device
				</Button>
			</div>
		</div>
	)
}
