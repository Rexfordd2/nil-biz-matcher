import type { DealLogEntry, IncomeCategory, PaymentKind } from '../../types'
import { isIsoDate, yearOf } from './dates'
import { payerKeyOf, payerNameOf } from './disclosure'
import { roundCents, safeAmount } from './money'
import { DEFAULT_TAX_SET_ASIDE_PERCENT, QUARTERLY_ESTIMATE_DATES, form1099ThresholdFor } from './nilRules'

export type PayerYearTotal = {
	payerKey: string
	payerName: string
	total: number
	cash: number
	inKind: number
	outsideUS: boolean
	/** A US payer at or over $600 in the year usually sends a 1099. */
	likely1099: boolean
	/** 1099-NEC for services, 1099-MISC for royalties; undefined when mixed or unknown. */
	likelyForm?: '1099-NEC' | '1099-MISC'
}

export type QuarterlyDate = { label: string; date: string }

export type TaxSummary = {
	year: number
	totalIncome: number
	cash: number
	inKind: number
	services: number
	royaltyLicensing: number
	uncategorized: number
	setAsidePercent: number
	suggestedSetAside: number
	payers: PayerYearTotal[]
	quarterlyDates: QuarterlyDate[]
	/** First quarterly date on or after today, if any. */
	nextQuarterlyDate?: QuarterlyDate
}

export function paymentKindOf(kind: unknown): PaymentKind {
	return kind === 'in_kind' ? 'in_kind' : 'cash'
}

export function incomeCategoryOf(cat: unknown): IncomeCategory {
	return cat === 'services' || cat === 'royalty_licensing' ? cat : 'unknown'
}

export function clampPercent(value: unknown): number {
	const n = typeof value === 'number' ? value : Number(value)
	if (!Number.isFinite(n)) return DEFAULT_TAX_SET_ASIDE_PERCENT
	return Math.min(100, Math.max(0, n))
}

export function quarterlyDatesFor(year: number): QuarterlyDate[] {
	return QUARTERLY_ESTIMATE_DATES.map(q => {
		const y = q.nextYear ? year + 1 : year
		return { label: q.label, date: `${y}-${String(q.month).padStart(2, '0')}-${String(q.day).padStart(2, '0')}` }
	})
}

/** Every year that has a payment, plus the current year, newest first. */
export function yearsWithIncome(deals: DealLogEntry[], currentYear: number): number[] {
	const years = new Set<number>([currentYear])
	for (const d of deals) {
		for (const p of d.payments || []) {
			const y = yearOf(p?.date)
			if (y) years.add(y)
		}
		const a = yearOf(d.agreedOn) ?? yearOf(d.startDate)
		if (a) years.add(a)
	}
	return Array.from(years).sort((a, b) => b - a)
}

/**
 * Yearly income summary from payments received in `year` (cash at face value, free products or
 * services at the fair market value the athlete entered). An estimate, not tax advice.
 */
export function computeTaxSummary(
	deals: DealLogEntry[],
	year: number,
	setAsidePercent: number = DEFAULT_TAX_SET_ASIDE_PERCENT,
	today?: string
): TaxSummary {
	const pct = clampPercent(setAsidePercent)
	let cash = 0
	let inKind = 0
	let services = 0
	let royaltyLicensing = 0
	let uncategorized = 0
	const payers = new Map<string, PayerYearTotal & { categories: Set<IncomeCategory> }>()

	for (const d of deals) {
		if (!d || d.status === 'dropped') continue
		for (const p of d.payments || []) {
			if (!p || !isIsoDate(p.date) || yearOf(p.date) !== year) continue
			const amount = safeAmount(p.amount)
			if (amount <= 0) continue
			const kind = paymentKindOf(p.kind)
			const cat = incomeCategoryOf(p.incomeCategory)
			if (kind === 'in_kind') inKind += amount
			else cash += amount
			if (cat === 'services') services += amount
			else if (cat === 'royalty_licensing') royaltyLicensing += amount
			else uncategorized += amount

			const key = payerKeyOf(d)
			const row =
				payers.get(key) ??
				{
					payerKey: key,
					payerName: payerNameOf(d) || d.title || 'Unnamed payer',
					total: 0,
					cash: 0,
					inKind: 0,
					outsideUS: false,
					likely1099: false,
					categories: new Set<IncomeCategory>(),
				}
			row.total += amount
			if (kind === 'in_kind') row.inKind += amount
			else row.cash += amount
			if (d.payerOutsideUS) row.outsideUS = true
			row.categories.add(cat)
			payers.set(key, row)
		}
	}

	const payerRows: PayerYearTotal[] = Array.from(payers.values())
		.map(({ categories, ...row }) => {
			const likely1099 = !row.outsideUS && row.total >= form1099ThresholdFor(year)
			let likelyForm: PayerYearTotal['likelyForm']
			if (likely1099 && categories.size === 1) {
				if (categories.has('services')) likelyForm = '1099-NEC'
				if (categories.has('royalty_licensing')) likelyForm = '1099-MISC'
			}
			const out: PayerYearTotal = {
				...row,
				total: roundCents(row.total),
				cash: roundCents(row.cash),
				inKind: roundCents(row.inKind),
				likely1099,
			}
			if (likelyForm) out.likelyForm = likelyForm
			return out
		})
		.sort((a, b) => b.total - a.total || a.payerName.localeCompare(b.payerName))

	const totalIncome = roundCents(cash + inKind)
	const quarterlyDates = quarterlyDatesFor(year)
	const summary: TaxSummary = {
		year,
		totalIncome,
		cash: roundCents(cash),
		inKind: roundCents(inKind),
		services: roundCents(services),
		royaltyLicensing: roundCents(royaltyLicensing),
		uncategorized: roundCents(uncategorized),
		setAsidePercent: pct,
		suggestedSetAside: roundCents((totalIncome * pct) / 100),
		payers: payerRows,
		quarterlyDates,
	}
	if (today) {
		const next = quarterlyDates.find(q => q.date >= today)
		if (next) summary.nextQuarterlyDate = next
	}
	return summary
}
