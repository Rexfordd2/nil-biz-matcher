import Papa from 'papaparse'
import type { DealLogEntry } from '../../types'
import { formatDate, isIsoDate, yearOf } from './dates'
import { agreementDateOf, computeDisclosureStatuses, payerNameOf, type DisclosureStatus } from './disclosure'
import { roundCents, safeAmount } from './money'
import { REVIEW_STATUS_LABELS, readReviewStatus } from './selfCheck'
import { incomeCategoryOf, paymentKindOf } from './tax'

export type ComplianceLogRow = {
	deal: string
	payer: string
	dateAgreed: string
	paymentDate: string
	amountUsd: number | ''
	cashOrInKind: string
	incomeType: string
	dealValueUsd: number | ''
	payer12MonthTotalUsd: number
	over600Line: string
	disclosureStatus: string
	disclosureDue: string
	disclosedToNilGoOn: string
	disclosureReference: string
	reviewStatus: string
	reportedToSchool: string
}

export const COMPLIANCE_LOG_HEADERS: Record<keyof ComplianceLogRow, string> = {
	deal: 'Deal',
	payer: 'Payer',
	dateAgreed: 'Date agreed',
	paymentDate: 'Payment date',
	amountUsd: 'Amount (USD)',
	cashOrInKind: 'Cash or in-kind',
	incomeType: 'Income type',
	dealValueUsd: 'Deal value (USD)',
	payer12MonthTotalUsd: 'Payer 12-month total (USD)',
	over600Line: 'Over $600 line',
	disclosureStatus: 'NIL Go status',
	disclosureDue: 'Disclosure due',
	disclosedToNilGoOn: 'Disclosed to NIL Go on',
	disclosureReference: 'Disclosure reference',
	reviewStatus: 'Review status',
	reportedToSchool: 'Reported to school',
}

const INCOME_TYPE_LABELS = { services: 'Services', royalty_licensing: 'Royalty or licensing', unknown: 'Not sure' } as const

/** Does the deal belong in the chosen year? Undated deals show in every year so they are not lost. */
export function dealInYear(deal: DealLogEntry, year: number | 'all'): boolean {
	if (year === 'all') return true
	const dates: string[] = []
	const agreed = agreementDateOf(deal)
	if (agreed) dates.push(agreed)
	for (const p of deal.payments || []) if (p && isIsoDate(p.date)) dates.push(p.date)
	if (dates.length === 0) return true
	return dates.some(d => yearOf(d) === year)
}

export type ComplianceLog = {
	rows: ComplianceLogRow[]
	deals: DealLogEntry[]
	statuses: Map<string, DisclosureStatus>
}

/**
 * One row per payment (or one row per deal with no payments). Disclosure statuses are worked out
 * from every deal, so a payer's 12-month total is right even across a year boundary.
 */
export function buildComplianceLog(allDeals: DealLogEntry[], year: number | 'all', today: string): ComplianceLog {
	const statuses = computeDisclosureStatuses(allDeals, today)
	const deals = allDeals
		.filter(d => d && d.status !== 'dropped' && dealInYear(d, year))
		.slice()
		.sort((a, b) => (agreementDateOf(a) || '9999').localeCompare(agreementDateOf(b) || '9999') || a.id.localeCompare(b.id))

	const rows: ComplianceLogRow[] = []
	for (const d of deals) {
		const s = statuses.get(d.id)
		const base = {
			deal: d.title || '(untitled deal)',
			payer: payerNameOf(d),
			dateAgreed: agreementDateOf(d) ?? '',
			dealValueUsd: safeAmount(d.valueEstimate) > 0 ? roundCents(safeAmount(d.valueEstimate)) : ('' as const),
			payer12MonthTotalUsd: roundCents(s?.payerTotal12mo ?? 0),
			over600Line: s?.overLine ? 'Yes' : 'No',
			disclosureStatus: s?.label ?? 'Not required',
			disclosureDue: s?.dueDate ?? '',
			disclosedToNilGoOn: isIsoDate(d.disclosedToNilGoOn) ? d.disclosedToNilGoOn : '',
			disclosureReference: d.disclosureReference ?? '',
			reviewStatus: REVIEW_STATUS_LABELS[readReviewStatus(d.reviewStatus)],
			reportedToSchool: d.reportedToSchool ? 'Yes' : 'No',
		}
		const payments = (d.payments || [])
			.filter(p => p && (year === 'all' || yearOf(p.date) === year))
			.slice()
			.sort((a, b) => (a.date || '').localeCompare(b.date || ''))
		if (payments.length === 0) {
			rows.push({ ...base, paymentDate: '', amountUsd: '', cashOrInKind: '', incomeType: '' })
			continue
		}
		for (const p of payments) {
			rows.push({
				...base,
				paymentDate: isIsoDate(p.date) ? p.date : '',
				amountUsd: roundCents(safeAmount(p.amount)),
				cashOrInKind: paymentKindOf(p.kind) === 'in_kind' ? 'In-kind (fair market value)' : 'Cash',
				incomeType: INCOME_TYPE_LABELS[incomeCategoryOf(p.incomeCategory)],
			})
		}
	}
	return { rows, deals, statuses }
}

/** CSV text with friendly headers. Cells that start like a formula are escaped for spreadsheets. */
export function complianceLogToCsv(rows: ComplianceLogRow[]): string {
	const keys = Object.keys(COMPLIANCE_LOG_HEADERS) as (keyof ComplianceLogRow)[]
	return Papa.unparse(
		{
			fields: keys.map(k => COMPLIANCE_LOG_HEADERS[k]),
			data: rows.map(r => keys.map(k => r[k])),
		},
		{ escapeFormulae: true, newline: '\r\n' }
	)
}

export function complianceLogFileName(athleteName: string | undefined, year: number | 'all', today: string): string {
	const slug = (athleteName || 'athlete')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 40) || 'athlete'
	return `nil-compliance-log-${slug}-${year === 'all' ? 'all-years' : year}-${today}.csv`
}

export function dateRangeLabel(year: number | 'all', deals: DealLogEntry[]): string {
	if (year !== 'all') return `Jan 1, ${year} to Dec 31, ${year}`
	const dates: string[] = []
	for (const d of deals) {
		const a = agreementDateOf(d)
		if (a) dates.push(a)
		for (const p of d.payments || []) if (p && isIsoDate(p.date)) dates.push(p.date)
	}
	if (dates.length === 0) return 'All dates'
	dates.sort()
	return `${formatDate(dates[0])} to ${formatDate(dates[dates.length - 1])}`
}
