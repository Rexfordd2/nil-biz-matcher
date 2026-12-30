/**
 * Offer math for the Recruiting Desk: yearly and total value, split into what the school
 * puts in the agreement and what is only an estimate (third-party NIL).
 */

import Papa from 'papaparse'
import type { Offer, OfferInput } from './types'

export const OFFER_GENERAL_WARNINGS: readonly string[] = [
	'Read any revenue-share contract with a parent, guardian or adviser before you sign.',
	'Watch for buyout or repayment clauses: what you would owe if you transfer or leave early.',
	'NIL money from third parties (brands, collectives) is not guaranteed by the school.',
]

export const HOUSE_SETTLEMENT_NOTE =
	'Since the House settlement (2025), Division I schools that opt in may pay athletes directly through revenue sharing ' +
	'(a cap of about $20.5M per school in 2025-26, rising to about $21.3M in 2026-27). A scholarship or aid agreement ' +
	'replaced the National Letter of Intent, and roster limits replaced scholarship limits in many sports.'

export type YearValue = {
	year: number
	aid: number
	revenueShare: number
	nilEstimate: number
	/** aid + revenue share: what the school's agreement says. */
	promised: number
	/** NIL estimate: not guaranteed. */
	estimated: number
	total: number
}

export type OfferValue = {
	aidPerYear: number
	years: number
	schedule: YearValue[]
	firstYear: YearValue
	totalPromised: number
	totalEstimated: number
	total: number
	/** Share of the total that is promised by the school, 0-1. */
	promisedShare: number
}

export function aidPerYear(offer: Pick<Offer, 'costOfAttendance' | 'scholarshipPercent'>): number {
	const pct = Math.max(0, Math.min(100, offer.scholarshipPercent || 0))
	return Math.round(Math.max(0, offer.costOfAttendance || 0) * (pct / 100))
}

/**
 * Value over the life of the offer. Aid counts for `contractYears` (one year when the
 * length is not set); revenue share counts for `revenueShareYears`; the NIL estimate runs
 * across the whole span. Nothing is discounted or adjusted for raises.
 */
export function offerValue(offer: Pick<Offer, 'costOfAttendance' | 'scholarshipPercent' | 'revenueSharePerYear' | 'revenueShareYears' | 'nilEstimatePerYear' | 'contractYears'>): OfferValue {
	const aid = aidPerYear(offer)
	const aidYears = offer.contractYears > 0 ? Math.floor(offer.contractYears) : 1
	const rsYears = Math.max(0, Math.floor(offer.revenueShareYears || 0))
	const rs = Math.max(0, offer.revenueSharePerYear || 0)
	const nil = Math.max(0, offer.nilEstimatePerYear || 0)
	const years = Math.max(1, aidYears, rs > 0 ? rsYears : 0)
	const schedule: YearValue[] = []
	for (let y = 1; y <= years; y++) {
		const a = y <= aidYears ? aid : 0
		const r = y <= rsYears ? rs : 0
		const promised = a + r
		schedule.push({ year: y, aid: a, revenueShare: r, nilEstimate: nil, promised, estimated: nil, total: promised + nil })
	}
	const totalPromised = schedule.reduce((s, y) => s + y.promised, 0)
	const totalEstimated = schedule.reduce((s, y) => s + y.estimated, 0)
	const total = totalPromised + totalEstimated
	return {
		aidPerYear: aid,
		years,
		schedule,
		firstYear: schedule[0],
		totalPromised,
		totalEstimated,
		total,
		promisedShare: total > 0 ? totalPromised / total : 0,
	}
}

/** Plain warnings for one offer, most important first. */
export function offerWarnings(offer: Offer): string[] {
	const out: string[] = []
	if (offer.revenueSharePerYear > 0) {
		out.push('Revenue-share contract: read it with a parent, guardian or adviser before you sign.')
		if (offer.division !== 'D1') {
			out.push('Revenue sharing under the House settlement is a Division I arrangement. Ask how this school is paying it.')
		}
	}
	if (offer.buyoutTerms.trim()) {
		out.push('Buyout or repayment terms: know exactly what you would owe if you transfer or leave early.')
	}
	if (offer.nilEstimatePerYear > 0) {
		out.push('Third-party NIL is an estimate, not a guarantee from the school.')
	}
	if (offer.rosterSpotGuaranteed !== 'yes') {
		out.push(
			offer.rosterSpotGuaranteed === 'no'
				? 'No guaranteed roster spot: ask what happens to your aid if you are cut.'
				: 'Roster spot not confirmed in writing: ask the coach and get it in the agreement.'
		)
	}
	if (!(offer.contractYears > 0)) {
		out.push('Agreement length not set, so totals count one year of aid.')
	}
	return out
}

export function formatUsd(amount: number): string {
	const n = Number.isFinite(amount) ? amount : 0
	return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

export function rosterLabel(v: Offer['rosterSpotGuaranteed']): string {
	return v === 'yes' ? 'Yes, in writing' : v === 'no' ? 'No' : 'Not confirmed'
}

export function emptyOfferInput(sport = ''): OfferInput {
	return {
		school: '',
		division: 'D1',
		sport,
		scholarshipPercent: 0,
		costOfAttendance: 0,
		revenueSharePerYear: 0,
		revenueShareYears: 0,
		nilEstimatePerYear: 0,
		rosterSpotGuaranteed: 'unknown',
		contractYears: 1,
		buyoutTerms: '',
		notes: '',
	}
}

export const OFFER_CSV_COLUMNS = [
	'school',
	'division',
	'sport',
	'scholarship_percent',
	'cost_of_attendance_per_year',
	'aid_per_year',
	'revenue_share_per_year',
	'revenue_share_years',
	'nil_estimate_per_year',
	'roster_spot_guaranteed',
	'contract_years',
	'first_year_promised',
	'first_year_estimated',
	'total_promised',
	'total_estimated',
	'total_value',
	'buyout_or_repayment_terms',
	'notes',
] as const

export function offersCsvRows(offers: readonly Offer[]): Array<Record<(typeof OFFER_CSV_COLUMNS)[number], string | number>> {
	return offers.map(o => {
		const v = offerValue(o)
		return {
			school: o.school,
			division: o.division,
			sport: o.sport,
			scholarship_percent: o.scholarshipPercent,
			cost_of_attendance_per_year: o.costOfAttendance,
			aid_per_year: v.aidPerYear,
			revenue_share_per_year: o.revenueSharePerYear,
			revenue_share_years: o.revenueShareYears,
			nil_estimate_per_year: o.nilEstimatePerYear,
			roster_spot_guaranteed: o.rosterSpotGuaranteed,
			contract_years: o.contractYears,
			first_year_promised: v.firstYear.promised,
			first_year_estimated: v.firstYear.estimated,
			total_promised: v.totalPromised,
			total_estimated: v.totalEstimated,
			total_value: v.total,
			buyout_or_repayment_terms: o.buyoutTerms,
			notes: o.notes,
		}
	})
}

/** Spreadsheet formula injection guard: a cell that starts with = + - @ is prefixed with '. */
function safeCell(v: string | number): string | number {
	if (typeof v !== 'string') return v
	return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
}

export function offersToCsv(offers: readonly Offer[]): string {
	const rows = offersCsvRows(offers).map(r =>
		Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safeCell(v)]))
	)
	return Papa.unparse({ fields: [...OFFER_CSV_COLUMNS], data: rows.map(r => OFFER_CSV_COLUMNS.map(c => r[c])) })
}

/** Browser-only: save a CSV file. */
export function downloadCsv(filename: string, csv: string): void {
	if (typeof document === 'undefined') return
	const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = filename
	document.body.appendChild(a)
	a.click()
	a.remove()
	URL.revokeObjectURL(url)
}
