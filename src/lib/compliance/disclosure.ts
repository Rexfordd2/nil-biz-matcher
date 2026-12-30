import type { DealLogEntry } from '../../types'
import { addBusinessDays, addDays, daysBetween, isIsoDate } from './dates'
import { safeAmount } from './money'
import {
	NIL_GO_AGGREGATION_WINDOW_DAYS,
	NIL_GO_REPORTING_BUSINESS_DAYS,
	NIL_GO_REPORTING_THRESHOLD_USD,
} from './nilRules'

/** A dated amount that counts toward a payer's total. */
export type CompensationEvent = {
	dealId: string
	date: string
	amount: number
	source: 'agreement' | 'payment'
}

export type TriggerSource = 'agreement' | 'payment' | 'payer_total'

export type DisclosureState = 'not_required' | 'needs_date' | 'due' | 'due_today' | 'overdue' | 'reported'

export type DisclosureStatus = {
	state: DisclosureState
	/** Short label for a chip, e.g. "Due in 3 days". */
	label: string
	/** Payer key used for the 12-month total. */
	payerKey: string
	payerName: string
	/** The payer's highest rolling 12-month total that includes this deal. */
	payerTotal12mo: number
	overLine: boolean
	/** Date that started the clock (deal agreed or payment received) for the open report. */
	triggerDate?: string
	/** payer_total: another deal from the same payer pushed the 12-month total over the line. */
	triggerSource?: TriggerSource
	dueDate?: string
	/** Calendar days until the due date (negative when overdue). */
	daysLeft?: number
}

/** Display name for who pays: payerName, else brandName. */
export function payerNameOf(deal: DealLogEntry): string {
	const payer = typeof deal.payerName === 'string' ? deal.payerName.trim() : ''
	if (payer) return payer
	const brand = typeof deal.brandName === 'string' ? deal.brandName.trim() : ''
	return brand
}

/** Grouping key: case and spacing do not matter; a deal with no names stands alone. */
export function payerKeyOf(deal: DealLogEntry): string {
	const name = payerNameOf(deal).toLowerCase().replace(/\s+/g, ' ')
	return name ? `payer:${name}` : `deal:${deal.id}`
}

/** Date the deal was entered: agreedOn, else startDate. */
export function agreementDateOf(deal: DealLogEntry): string | undefined {
	if (isIsoDate(deal.agreedOn)) return deal.agreedOn
	if (isIsoDate(deal.startDate)) return deal.startDate
	return undefined
}

/**
 * Dated amounts for one deal. The agreed value counts on the agreement date; payments add
 * only what goes beyond the amount already counted, so value and payments are never counted twice.
 */
export function dealCompensationEvents(deal: DealLogEntry): CompensationEvent[] {
	const events: CompensationEvent[] = []
	const agreedOn = agreementDateOf(deal)
	const committed = safeAmount(deal.valueEstimate)
	let counted = 0
	if (agreedOn && committed > 0) {
		events.push({ dealId: deal.id, date: agreedOn, amount: committed, source: 'agreement' })
		counted = committed
	}
	const payments = (Array.isArray(deal.payments) ? deal.payments : [])
		.filter(p => p && isIsoDate(p.date) && safeAmount(p.amount) > 0)
		.slice()
		.sort((a, b) => a.date.localeCompare(b.date))
	let paid = 0
	for (const p of payments) {
		paid += safeAmount(p.amount)
		const extra = paid - counted
		if (extra > 0) {
			events.push({ dealId: deal.id, date: p.date, amount: extra, source: 'payment' })
			counted = paid
		} else {
			// Payment inside the agreed value: still a payment the athlete may need to report
			// once over the line, so keep a zero-amount marker for its date.
			events.push({ dealId: deal.id, date: p.date, amount: 0, source: 'payment' })
		}
	}
	return events
}

/** Sum of amounts in the window (date - 365 days, date]. */
export function rollingTotal(events: CompensationEvent[], asOf: string): number {
	const start = addDays(asOf, -NIL_GO_AGGREGATION_WINDOW_DAYS)
	let total = 0
	for (const e of events) {
		if (e.date > start && e.date <= asOf) total += e.amount
	}
	return total
}

export function dueDateFor(triggerDate: string): string {
	return addBusinessDays(triggerDate, NIL_GO_REPORTING_BUSINESS_DAYS)
}

type Obligation = { date: string; source: TriggerSource }

/**
 * Report obligations for one deal: the first moment the payer's 12-month total is at or over
 * the line while this deal is in the window, then each later payment on this deal.
 */
function obligationsFor(deal: DealLogEntry, payerEvents: CompensationEvent[]): { obligations: Obligation[]; maxTotal: number } {
	const own = payerEvents.filter(e => e.dealId === deal.id)
	if (own.length === 0) return { obligations: [], maxTotal: 0 }
	const firstOwn = own.reduce((min, e) => (e.date < min ? e.date : min), own[0].date)
	const lastOwn = own.reduce((max, e) => (e.date > max ? e.date : max), own[0].date)
	const candidateDates = Array.from(new Set(payerEvents.map(e => e.date))).sort()
	let maxTotal = 0
	let first: Obligation | undefined
	for (const date of candidateDates) {
		if (date < firstOwn) continue
		// This deal is in the window only while one of its own events is in (date - 365, date].
		const start = addDays(date, -NIL_GO_AGGREGATION_WINDOW_DAYS)
		const inWindow = own.some(e => e.date > start && e.date <= date)
		if (!inWindow) {
			if (date > lastOwn) break
			continue
		}
		const total = rollingTotal(payerEvents, date)
		if (total > maxTotal) maxTotal = total
		if (!first && total >= NIL_GO_REPORTING_THRESHOLD_USD) {
			const sourceEvent = own.find(e => e.date === date)
			first = { date, source: sourceEvent?.source ?? 'payer_total' }
		}
	}
	if (!first) return { obligations: [], maxTotal }
	const later = own
		.filter(e => e.source === 'payment' && e.date > first!.date)
		.map(e => ({ date: e.date, source: 'payment' as const }))
	const seen = new Set<string>()
	const obligations = [first, ...later].filter(o => (seen.has(o.date) ? false : (seen.add(o.date), true)))
	return { obligations, maxTotal }
}

function chipLabel(state: DisclosureState, daysLeft?: number): string {
	switch (state) {
		case 'not_required':
			return 'Not required'
		case 'needs_date':
			return 'Add date agreed'
		case 'reported':
			return 'Reported'
		case 'due_today':
			return 'Due today'
		case 'overdue':
			return 'Overdue'
		case 'due':
			return `Due in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`
	}
}

/**
 * NIL Go disclosure status for every deal, keyed by deal id.
 * `today` is YYYY-MM-DD in the user's time zone.
 */
export function computeDisclosureStatuses(deals: DealLogEntry[], today: string): Map<string, DisclosureStatus> {
	const live = deals.filter(d => d && d.status !== 'dropped')
	const byPayer = new Map<string, CompensationEvent[]>()
	for (const d of live) {
		const key = payerKeyOf(d)
		const list = byPayer.get(key) ?? []
		list.push(...dealCompensationEvents(d))
		byPayer.set(key, list)
	}

	const out = new Map<string, DisclosureStatus>()
	for (const d of deals) {
		if (!d) continue
		const payerKey = payerKeyOf(d)
		const base = { payerKey, payerName: payerNameOf(d) }
		if (d.status === 'dropped') {
			out.set(d.id, { ...base, state: 'not_required', label: chipLabel('not_required'), payerTotal12mo: 0, overLine: false })
			continue
		}
		const payerEvents = byPayer.get(payerKey) ?? []
		const { obligations, maxTotal } = obligationsFor(d, payerEvents)
		const overLine = obligations.length > 0
		const hasUndatedValue = !agreementDateOf(d) && safeAmount(d.valueEstimate) > 0

		if (!overLine) {
			const state: DisclosureState = hasUndatedValue ? 'needs_date' : 'not_required'
			out.set(d.id, { ...base, state, label: chipLabel(state), payerTotal12mo: maxTotal, overLine: false })
			continue
		}

		const disclosedOn = isIsoDate(d.disclosedToNilGoOn) ? d.disclosedToNilGoOn : undefined
		const open = obligations.find(o => !disclosedOn || o.date > disclosedOn)
		if (!open) {
			const last = obligations[obligations.length - 1]
			out.set(d.id, {
				...base,
				state: 'reported',
				label: chipLabel('reported'),
				payerTotal12mo: maxTotal,
				overLine: true,
				triggerDate: last.date,
				triggerSource: last.source,
				dueDate: dueDateFor(last.date),
			})
			continue
		}
		const dueDate = dueDateFor(open.date)
		const daysLeft = daysBetween(today, dueDate)
		const state: DisclosureState = daysLeft < 0 ? 'overdue' : daysLeft === 0 ? 'due_today' : 'due'
		out.set(d.id, {
			...base,
			state,
			label: chipLabel(state, daysLeft),
			payerTotal12mo: maxTotal,
			overLine: true,
			triggerDate: open.date,
			triggerSource: open.source,
			dueDate,
			daysLeft,
		})
	}
	return out
}
