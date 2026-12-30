import { forwardRef } from 'react'
import type { RecruitingPlanData } from '../../recruiting/desk/plan'
import { formatIsoDate, isIsoDate } from '../../recruiting/desk/dates'
import { formatUsd, rosterLabel } from '../../recruiting/desk/offers'
import { COMMITMENT_CHECKLIST, SIGNING_NOTE } from '../../recruiting/desk/visits'
import { RULES_SOURCE_NOTE } from '../../recruiting/rules/calendar'

type Props = { plan: RecruitingPlanData }

const th = 'border-b border-[#B08D57] px-2 py-1 text-left text-[10px] font-semibold uppercase tracking-widest text-[#8A6A3B]'
const td = 'border-b border-[#E3D8C3] px-2 py-1 align-top'

function Heading({ children }: { children: string }) {
	return <h2 className="mb-1 mt-4 font-serif text-base font-semibold text-[#0E2347]">{children}</h2>
}

/**
 * The printable "Recruiting plan". Plain, high-contrast and compact so a parent can read
 * it on one or two printed pages. Rendered on screen as a preview and printed with
 * react-to-print.
 */
const RecruitingPlanPrint = forwardRef<HTMLDivElement, Props>(function RecruitingPlanPrint({ plan }, ref) {
	return (
		<div ref={ref} className="min-w-[36rem] bg-white p-4 text-[12px] leading-snug text-[#13203B] sm:p-6" data-testid="recruiting-plan-print">
			<header className="text-center">
				<div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A6A3B]">NIL Roster · Recruiting Desk</div>
				<h1 className="mt-1 font-serif text-2xl font-semibold text-[#0E2347]">Recruiting plan</h1>
				<div className="mx-auto mt-2 h-1 w-full max-w-md border-y border-[#B08D57]" aria-hidden="true" />
			</header>

			<dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
				<div>
					<dt className="text-[10px] uppercase tracking-widest text-[#8A6A3B]">Athlete</dt>
					<dd className="font-semibold">{plan.athleteName}</dd>
				</div>
				<div>
					<dt className="text-[10px] uppercase tracking-widest text-[#8A6A3B]">Sport</dt>
					<dd className="font-semibold">{plan.sportLabel}</dd>
				</div>
				<div>
					<dt className="text-[10px] uppercase tracking-widest text-[#8A6A3B]">Grad year</dt>
					<dd className="font-semibold">{plan.gradYear}</dd>
				</div>
				<div>
					<dt className="text-[10px] uppercase tracking-widest text-[#8A6A3B]">Prepared</dt>
					<dd className="font-semibold">{plan.preparedOn}</dd>
				</div>
			</dl>
			<p className="mt-2 rounded border border-[#B08D57]/60 px-2 py-1 font-serif text-sm" data-testid="plan-contact-line">
				{plan.contactText} <span className="text-[11px] text-[#4D5466]">(Verify on the NCAA site or with your coach.)</span>
			</p>

			<Heading>Shortlisted programs</Heading>
			{plan.shortlist.length === 0 ? (
				<p className="text-[#4D5466]">None starred yet in Program search.</p>
			) : (
				<table className="w-full border-collapse">
					<thead>
						<tr>
							<th className={th}>Program</th>
							<th className={th}>Status</th>
							<th className={th}>Notes</th>
						</tr>
					</thead>
					<tbody>
						{plan.shortlist.map((s, i) => (
							<tr key={`${s.name}-${i}`}>
								<td className={td}>
									<div className="font-semibold">{s.name}</div>
									{s.place && <div className="text-[10px] text-[#4D5466]">{s.place}</div>}
								</td>
								<td className={td}>{s.status}</td>
								<td className={td}>{s.notes}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
			{plan.shortlistMore > 0 && <p className="mt-1 text-[10px] text-[#4D5466]">Plus {plan.shortlistMore} more starred in Program search.</p>}

			<Heading>Visit schedule</Heading>
			{plan.visits.length === 0 ? (
				<p className="text-[#4D5466]">No visits planned yet.</p>
			) : (
				<table className="w-full border-collapse">
					<thead>
						<tr>
							<th className={th}>Date</th>
							<th className={th}>School</th>
							<th className={th}>Type</th>
							<th className={th}>Who's going</th>
						</tr>
					</thead>
					<tbody>
						{plan.visits.map(v => (
							<tr key={v.id}>
								<td className={td}>{isIsoDate(v.date) ? formatIsoDate(v.date) : 'Not set'}</td>
								<td className={td}>{v.school}</td>
								<td className={td}>{v.kind === 'official' ? 'Official' : 'Unofficial'}</td>
								<td className={td}>{v.whoGoing}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}

			<Heading>Offer comparison</Heading>
			{plan.offers.length === 0 ? (
				<p className="text-[#4D5466]">No offers recorded yet.</p>
			) : (
				<table className="w-full border-collapse" data-testid="plan-offer-table">
					<thead>
						<tr>
							<th className={th}>School</th>
							<th className={th}>Aid / yr</th>
							<th className={th}>Revenue share</th>
							<th className={th}>NIL estimate</th>
							<th className={th}>Roster spot</th>
							<th className={th}>Total promised</th>
							<th className={th}>Total est.</th>
						</tr>
					</thead>
					<tbody>
						{plan.offers.map(({ offer: o, value: v }) => (
							<tr key={o.id}>
								<td className={td}>
									<div className="font-semibold">{o.school}</div>
									<div className="text-[10px] text-[#4D5466]">
										{[o.division, o.contractYears ? `${o.contractYears} yr agreement` : 'length not set'].join(' · ')}
									</div>
									{o.buyoutTerms && <div className="text-[10px] text-[#7A1F2B]">Buyout/repayment: {o.buyoutTerms}</div>}
								</td>
								<td className={td}>
									{formatUsd(v.aidPerYear)} <span className="text-[10px] text-[#4D5466]">({o.scholarshipPercent}%)</span>
								</td>
								<td className={td}>{o.revenueSharePerYear ? `${formatUsd(o.revenueSharePerYear)} × ${o.revenueShareYears || 0} yr` : '—'}</td>
								<td className={td}>{o.nilEstimatePerYear ? `${formatUsd(o.nilEstimatePerYear)}/yr` : '—'}</td>
								<td className={td}>{rosterLabel(o.rosterSpotGuaranteed)}</td>
								<td className={`${td} font-semibold`}>{formatUsd(v.totalPromised)}</td>
								<td className={td}>{formatUsd(v.totalEstimated)}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
			<p className="mt-1 text-[10px] text-[#4D5466]">
				Promised = aid and revenue share in the school's agreement. Estimated = third-party NIL, which is not guaranteed. Read any revenue-share contract with a parent,
				guardian or adviser, and watch buyout or repayment clauses.
			</p>

			<Heading>Before committing</Heading>
			<ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
				{COMMITMENT_CHECKLIST.filter(i => plan.isMinorLikely || !i.minorsOnly).map(i => (
					<li key={i.id} className="flex items-start gap-2 py-0.5">
						<span className="mt-[1px] inline-block h-3 w-3 shrink-0 border border-[#13203B] text-center text-[9px] leading-[10px]" aria-hidden="true">
							{plan.checklist[i.id] ? '✓' : ''}
						</span>
						<span>
							{i.label}
							<span className="sr-only">{plan.checklist[i.id] ? ' (done)' : ' (not yet)'}</span>
						</span>
					</li>
				))}
			</ul>
			<p className="mt-1 text-[11px] font-semibold text-[#7A1F2B]">{SIGNING_NOTE}</p>

			<footer className="mt-4 border-t border-[#B08D57] pt-2 text-[9px] text-[#4D5466]">
				Rules checked {plan.rulesCheckedOn}. {RULES_SOURCE_NOTE} Money figures are the athlete's own notes, kept on their device.
			</footer>
		</div>
	)
})

export default RecruitingPlanPrint
