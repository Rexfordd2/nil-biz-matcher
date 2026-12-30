import { useMemo, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import Card from '../ui/Card'
import Button from '../ui/Button'
import type { AthleteProfile, DealLogEntry } from '../../types'
import {
	buildComplianceLog,
	complianceLogFileName,
	complianceLogToCsv,
	dateRangeLabel,
} from '../../lib/compliance/complianceLog'
import { formatDate } from '../../lib/compliance/dates'
import { formatUsd } from '../../lib/compliance/money'
import { DEFAULT_TAX_SET_ASIDE_PERCENT, IRS_URL, RULES_CHECKED_LABEL, form1099ThresholdFor } from '../../lib/compliance/nilRules'
import { clampPercent, computeTaxSummary, yearsWithIncome } from '../../lib/compliance/tax'
import ComplianceLogPrint from './ComplianceLogPrint'

type Props = {
	athlete: AthleteProfile | null
	deals: DealLogEntry[]
	today: string
}

const SET_ASIDE_KEY = 'nilroster.taxSetAsidePercent'

function readStoredPercent(): number {
	try {
		const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SET_ASIDE_KEY) : null
		return raw === null ? DEFAULT_TAX_SET_ASIDE_PERCENT : clampPercent(Number(raw))
	} catch {
		return DEFAULT_TAX_SET_ASIDE_PERCENT
	}
}

function downloadText(fileName: string, text: string) {
	const blob = new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8;' })
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = fileName
	document.body.appendChild(a)
	a.click()
	a.remove()
	setTimeout(() => URL.revokeObjectURL(url), 0)
}

export default function ComplianceLogPanel({ athlete, deals, today }: Props) {
	const currentYear = Number(today.slice(0, 4))
	const years = useMemo(() => yearsWithIncome(deals, currentYear), [deals, currentYear])
	const [year, setYear] = useState<number | 'all'>(currentYear)
	const [percent, setPercent] = useState<number>(() => readStoredPercent())
	const printRef = useRef<HTMLDivElement>(null)

	const taxYear = year === 'all' ? currentYear : year
	const log = useMemo(() => buildComplianceLog(deals, year, today), [deals, year, today])
	const tax = useMemo(() => computeTaxSummary(deals, taxYear, percent, today), [deals, taxYear, percent, today])
	const rangeLabel = dateRangeLabel(year, log.deals)
	const open = Array.from(log.statuses.values()).filter(s => s.state === 'due' || s.state === 'due_today' || s.state === 'overdue')
	const overdue = open.filter(s => s.state === 'overdue').length
	const likely1099 = tax.payers.filter(p => p.likely1099)

	const handlePrint = useReactToPrint({
		contentRef: printRef,
		documentTitle: `${athlete?.name || 'Athlete'} - NIL compliance log`,
		pageStyle: '@page { size: letter landscape; margin: 12mm; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
	})

	function updatePercent(raw: string) {
		const next = raw === '' ? 0 : clampPercent(Number(raw))
		setPercent(next)
		try {
			window.localStorage.setItem(SET_ASIDE_KEY, String(next))
		} catch {
			// Storage can be unavailable (private mode); the value still applies for this visit.
		}
	}

	function handleCsv() {
		downloadText(complianceLogFileName(athlete?.name, year, today), complianceLogToCsv(log.rows))
	}

	return (
		<Card className="card-ruled lg:col-span-3" title="Compliance log">
			<div className="space-y-5" data-testid="compliance-log-panel">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div className="space-y-1">
						<p className="text-sm text-slate-700">
							A clean record for school reporting: every deal, payment, NIL Go deadline and review status, plus a tax summary.
						</p>
						<p className="text-xs text-slate-600">{RULES_CHECKED_LABEL}</p>
					</div>
					<label className="flex flex-col gap-1 shrink-0">
						<span>Range</span>
						<select
							value={String(year)}
							onChange={e => setYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
							className="ui-input min-w-[140px]"
							data-testid="compliance-log-year"
						>
							{years.map(y => (
								<option key={y} value={y}>
									{y}
								</option>
							))}
							<option value="all">All dates</option>
						</select>
					</label>
				</div>

				<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
					<Stat label="Deals in range" value={String(log.deals.length)} />
					<Stat label="NIL Go reports open" value={String(open.length)} tone={open.length > 0 ? 'warn' : 'plain'} note={overdue > 0 ? `${overdue} overdue` : undefined} />
					<Stat label={`NIL income ${tax.year}`} value={formatUsd(tax.totalIncome)} />
					<Stat label="Suggested set-aside" value={formatUsd(tax.suggestedSetAside)} note={`${tax.setAsidePercent}% estimate`} />
				</div>

				<div className="flex flex-col gap-2 sm:flex-row">
					<Button onClick={handleCsv} data-testid="compliance-log-csv">Download CSV</Button>
					<Button variant="secondary" onClick={() => handlePrint()} data-testid="compliance-log-print-button">
						Print or save PDF
					</Button>
				</div>

				<div className="rule-double" />

				<section className="space-y-3" data-testid="tax-summary">
					<div>
						<div className="eyebrow">Taxes</div>
						<h4 className="font-serif text-lg font-semibold text-slate-900">Set-aside and 1099 tracker, {tax.year}</h4>
					</div>
					<div className="grid grid-cols-1 gap-3 md:grid-cols-3">
						<div className="rounded-md border border-border bg-surface p-3 text-sm space-y-1">
							<Row label="Total NIL income" value={formatUsd(tax.totalIncome)} strong />
							<Row label="Cash" value={formatUsd(tax.cash)} />
							<Row label="Free products or services" value={formatUsd(tax.inKind)} />
							<Row label="Services" value={formatUsd(tax.services)} />
							<Row label="Royalty or licensing" value={formatUsd(tax.royaltyLicensing)} />
							{tax.uncategorized > 0 && <Row label="Type not set" value={formatUsd(tax.uncategorized)} />}
						</div>
						<div className="rounded-md border border-border bg-surface p-3 text-sm space-y-2">
							<label className="flex flex-col gap-1">
								<span>Set-aside percent (estimate)</span>
								<div className="flex items-center gap-2">
									<input
										type="number"
										min={0}
										max={100}
										step={1}
										value={percent}
										onChange={e => updatePercent(e.target.value)}
										className="ui-input w-24"
										data-testid="tax-set-aside-percent"
									/>
									<span className="text-slate-700">%</span>
								</div>
							</label>
							<Row label="Suggested set-aside" value={formatUsd(tax.suggestedSetAside)} strong />
							<p className="text-xs text-slate-600">
								An estimate to help you save, not tax advice. Free products count at fair market value. Your real tax depends on your
								whole year; see IRS guidance at <a className="ink-link" href={IRS_URL} target="_blank" rel="noreferrer">irs.gov</a> or ask a tax professional.
							</p>
						</div>
						<div className="rounded-md border border-border bg-surface p-3 text-sm space-y-2">
							<div className="font-semibold text-slate-900">Federal quarterly estimate dates</div>
							<ul className="space-y-1">
								{tax.quarterlyDates.map(q => (
									<li key={q.date} className="flex justify-between gap-2">
										<span className="text-slate-700">{q.label}</span>
										<span className={q.date === tax.nextQuarterlyDate?.date ? 'font-semibold text-brand-navy' : 'text-slate-900'}>
											{formatDate(q.date)}
										</span>
									</li>
								))}
							</ul>
							<p className="text-xs text-slate-600">A date on a weekend or holiday moves to the next business day.</p>
						</div>
					</div>
					<div className="rounded-md border border-border bg-surface p-3 text-sm">
						<div className="font-semibold text-slate-900 mb-1">Payers who usually send a 1099</div>
						{likely1099.length === 0 ? (
							<p className="text-slate-600">No US payer has paid you {formatUsd(form1099ThresholdFor(tax.year))} or more in {tax.year} yet.</p>
						) : (
							<ul className="space-y-1">
								{likely1099.map(p => (
									<li key={p.payerKey} className="flex flex-wrap justify-between gap-2">
										<span className="text-slate-900">{p.payerName}</span>
										<span className="text-slate-700">
											{formatUsd(p.total)}
											{p.likelyForm ? ` · likely ${p.likelyForm}` : ''}
										</span>
									</li>
								))}
							</ul>
						)}
						<p className="mt-2 text-xs text-slate-600">
							US businesses that pay you {formatUsd(form1099ThresholdFor(tax.year))} or more in a year usually send a Form 1099 by early the next year (the line rose from $600 to $2,000 for payments made in 2026 on). Payments through apps or card
							platforms may come on a 1099-K instead. Income counts even without a form.
						</p>
					</div>
				</section>

				{/* Off-screen printable page for react-to-print. */}
				<div style={{ display: 'none' }} aria-hidden="true">
					<ComplianceLogPrint
						ref={printRef}
						athleteName={athlete?.name ?? ''}
						school={athlete?.school ?? ''}
						rangeLabel={rangeLabel}
						preparedOn={today}
						year={year}
						log={log}
						tax={tax}
					/>
				</div>
			</div>
		</Card>
	)
}

function Stat({ label, value, note, tone = 'plain' }: { label: string; value: string; note?: string; tone?: 'plain' | 'warn' }) {
	return (
		<div className="rounded-md border border-border bg-surface p-3">
			<div className="eyebrow">{label}</div>
			<div className={`font-serif text-xl font-semibold ${tone === 'warn' ? 'text-brand-oxblood' : 'text-slate-900'}`}>{value}</div>
			{note && <div className="text-xs text-slate-600">{note}</div>}
		</div>
	)
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
	return (
		<div className="flex justify-between gap-2">
			<span className="text-slate-700">{label}</span>
			<span className={strong ? 'font-semibold text-slate-900' : 'text-slate-900'}>{value}</span>
		</div>
	)
}
