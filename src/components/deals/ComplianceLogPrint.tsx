import { forwardRef } from 'react'
import type { DealLogEntry } from '../../types'
import type { ComplianceLog } from '../../lib/compliance/complianceLog'
import { agreementDateOf } from '../../lib/compliance/disclosure'
import { formatDate, isIsoDate, yearOf } from '../../lib/compliance/dates'
import { formatUsd, safeAmount } from '../../lib/compliance/money'
import { IRS_URL, RULES_CHECKED_LABEL, form1099ThresholdFor } from '../../lib/compliance/nilRules'
import { REVIEW_STATUS_LABELS, readReviewStatus } from '../../lib/compliance/selfCheck'
import type { TaxSummary } from '../../lib/compliance/tax'

type Props = {
	athleteName: string
	school: string
	rangeLabel: string
	preparedOn: string
	year: number | 'all'
	log: ComplianceLog
	tax: TaxSummary
}

function paidInRange(deal: DealLogEntry, year: number | 'all'): number {
	return (deal.payments || [])
		.filter(p => p && isIsoDate(p.date) && (year === 'all' || yearOf(p.date) === year))
		.reduce((sum, p) => sum + safeAmount(p.amount), 0)
}

/** The printable page. Rendered off screen and handed to react-to-print. */
const ComplianceLogPrint = forwardRef<HTMLDivElement, Props>(function ComplianceLogPrint(
	{ athleteName, school, rangeLabel, preparedOn, year, log, tax },
	ref
) {
	const totalValue = log.deals.reduce((s, d) => s + safeAmount(d.valueEstimate), 0)
	const totalPaid = log.deals.reduce((s, d) => s + paidInRange(d, year), 0)
	const th = 'px-2 py-1.5 text-left text-[9pt] font-semibold uppercase tracking-wider text-[#8A6A3B] border-b border-[#B08D57]'
	const td = 'px-2 py-1.5 align-top text-[9.5pt] border-b border-[#E3D8C3]'
	return (
		<div ref={ref} className="bg-white text-[#13203B] p-2 font-sans" data-testid="compliance-log-print">
			<header className="mb-3">
				<div className="text-[9pt] font-semibold uppercase tracking-[0.18em] text-[#8A6A3B]">NIL Roster · Compliance log</div>
				<h1 className="font-serif text-[20pt] font-semibold leading-tight mt-1">{athleteName || 'Athlete'}</h1>
				<div className="text-[10.5pt] text-[#34405A]">
					{school || 'School not set'} · {rangeLabel} · Prepared {formatDate(preparedOn)}
				</div>
				<div className="rule-double mt-2" />
			</header>

			<section className="mb-4">
				<h2 className="font-serif text-[13pt] font-semibold mb-1">Deals and NIL Go disclosures</h2>
				<table className="w-full border-collapse">
					<thead>
						<tr>
							<th className={th}>Deal</th>
							<th className={th}>Payer</th>
							<th className={th}>Agreed</th>
							<th className={th}>Value</th>
							<th className={th}>Paid</th>
							<th className={th}>Payer 12-mo</th>
							<th className={th}>NIL Go</th>
							<th className={th}>Due</th>
							<th className={th}>Reported on</th>
							<th className={th}>Review</th>
						</tr>
					</thead>
					<tbody>
						{log.deals.map(d => {
							const s = log.statuses.get(d.id)
							return (
								<tr key={d.id}>
									<td className={td}>
										{d.title || '(untitled deal)'}
										{d.disclosureReference ? <div className="text-[8.5pt] text-[#4D5466]">Ref: {d.disclosureReference}</div> : null}
									</td>
									<td className={td}>{s?.payerName || '—'}</td>
									<td className={td}>{formatDate(agreementDateOf(d)) || '—'}</td>
									<td className={td}>{safeAmount(d.valueEstimate) > 0 ? formatUsd(safeAmount(d.valueEstimate)) : '—'}</td>
									<td className={td}>{formatUsd(paidInRange(d, year))}</td>
									<td className={td}>{formatUsd(s?.payerTotal12mo ?? 0)}</td>
									<td className={td}>{s?.label ?? 'Not required'}</td>
									<td className={td}>{formatDate(s?.dueDate) || '—'}</td>
									<td className={td}>{formatDate(d.disclosedToNilGoOn) || '—'}</td>
									<td className={td}>{REVIEW_STATUS_LABELS[readReviewStatus(d.reviewStatus)]}</td>
								</tr>
							)
						})}
						{log.deals.length === 0 && (
							<tr>
								<td className={td} colSpan={10}>No deals in this range.</td>
							</tr>
						)}
					</tbody>
					<tfoot>
						<tr>
							<td className={`${td} font-semibold`} colSpan={3}>Totals ({log.deals.length} {log.deals.length === 1 ? 'deal' : 'deals'})</td>
							<td className={`${td} font-semibold`}>{formatUsd(totalValue)}</td>
							<td className={`${td} font-semibold`}>{formatUsd(totalPaid)}</td>
							<td className={td} colSpan={5} />
						</tr>
					</tfoot>
				</table>
			</section>

			<section className="mb-4 break-inside-avoid">
				<h2 className="font-serif text-[13pt] font-semibold mb-1">Tax summary for {tax.year} (estimate)</h2>
				<table className="w-full border-collapse max-w-[520px]">
					<tbody>
						<tr><td className={td}>Total NIL income</td><td className={`${td} font-semibold`}>{formatUsd(tax.totalIncome)}</td></tr>
						<tr><td className={td}>Cash</td><td className={td}>{formatUsd(tax.cash)}</td></tr>
						<tr><td className={td}>Free products or services (fair market value)</td><td className={td}>{formatUsd(tax.inKind)}</td></tr>
						<tr><td className={td}>Suggested set-aside ({tax.setAsidePercent}%)</td><td className={`${td} font-semibold`}>{formatUsd(tax.suggestedSetAside)}</td></tr>
					</tbody>
				</table>
				<div className="mt-2 text-[9.5pt]">
					<div className="font-semibold">Payers who usually send a 1099</div>
					{tax.payers.filter(p => p.likely1099).length === 0 ? (
						<div className="text-[#4D5466]">None at or over {formatUsd(form1099ThresholdFor(tax.year))} this year.</div>
					) : (
						<ul className="list-disc pl-5">
							{tax.payers.filter(p => p.likely1099).map(p => (
								<li key={p.payerKey}>
									{p.payerName}: {formatUsd(p.total)}
									{p.likelyForm ? ` (likely ${p.likelyForm})` : ''}
								</li>
							))}
						</ul>
					)}
				</div>
				<div className="mt-2 text-[9.5pt]">
					<span className="font-semibold">Federal quarterly estimated-tax dates: </span>
					{tax.quarterlyDates.map(q => formatDate(q.date)).join(' · ')}
				</div>
			</section>

			<footer className="mt-4 text-[8.5pt] text-[#4D5466]">
				<div className="rule-double mb-2" />
				<p>{RULES_CHECKED_LABEL} NIL Go reports are due 5 business days after a deal is agreed or a payment arrives once one payer reaches $600 in 12 months; weekends are skipped, holidays are not.</p>
				<p>Tax figures are estimates, not tax advice. See IRS guidance at {IRS_URL} or ask a tax professional.</p>
			</footer>
		</div>
	)
})

export default ComplianceLogPrint
