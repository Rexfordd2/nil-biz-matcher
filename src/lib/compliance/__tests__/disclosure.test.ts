import { describe, expect, it } from 'vitest'
import { computeDisclosureStatuses, dealCompensationEvents, payerKeyOf, rollingTotal } from '../disclosure'
import { deal } from './fixtures'

const TODAY = '2026-12-23'

describe('NIL Go disclosure engine', () => {
	it('does not require a report under the $600 line', () => {
		const s = computeDisclosureStatuses([deal({ valueEstimate: 599, agreedOn: '2026-12-21' })], TODAY).get('deal-1')!
		expect(s.state).toBe('not_required')
		expect(s.label).toBe('Not required')
		expect(s.overLine).toBe(false)
		expect(s.payerTotal12mo).toBe(599)
	})

	it('flags a $600 deal and counts down 5 business days from the date agreed', () => {
		const d = deal({ valueEstimate: 600, agreedOn: '2026-12-21' })
		const due = computeDisclosureStatuses([d], TODAY).get('deal-1')!
		expect(due).toMatchObject({ state: 'due', label: 'Due in 5 days', dueDate: '2026-12-28', daysLeft: 5, overLine: true, triggerSource: 'agreement' })
		expect(computeDisclosureStatuses([d], '2026-12-27').get('deal-1')!.label).toBe('Due in 1 day')
		expect(computeDisclosureStatuses([d], '2026-12-28').get('deal-1')!.state).toBe('due_today')
		expect(computeDisclosureStatuses([d], '2026-12-29').get('deal-1')!.state).toBe('overdue')
	})

	it('uses startDate when no agreed date is set, and asks for a date when neither is', () => {
		expect(computeDisclosureStatuses([deal({ valueEstimate: 900, startDate: '2026-12-21' })], TODAY).get('deal-1')!.dueDate).toBe('2026-12-28')
		const undated = computeDisclosureStatuses([deal({ valueEstimate: 900 })], TODAY).get('deal-1')!
		expect(undated.state).toBe('needs_date')
		expect(undated.label).toBe('Add date agreed')
	})

	it('marks a deal reported once disclosed on or after the trigger date', () => {
		const d = deal({ valueEstimate: 1000, agreedOn: '2026-12-21', disclosedToNilGoOn: '2026-12-22' })
		expect(computeDisclosureStatuses([d], '2027-02-01').get('deal-1')!.state).toBe('reported')
	})

	it('reopens the clock for a payment received after the report', () => {
		const d = deal({
			valueEstimate: 1000,
			agreedOn: '2026-12-01',
			disclosedToNilGoOn: '2026-12-02',
			payments: [{ date: '2026-12-21', amount: 500, currency: 'USD' }],
		})
		const s = computeDisclosureStatuses([d], TODAY).get('deal-1')!
		expect(s.state).toBe('due')
		expect(s.triggerSource).toBe('payment')
		expect(s.dueDate).toBe('2026-12-28')
	})

	it('adds up one payer across deals, ignoring case and spacing, and flags both deals', () => {
		const a = deal({ id: 'a', brandName: 'Bean Co', valueEstimate: 400, agreedOn: '2026-10-01', disclosedToNilGoOn: undefined })
		const b = deal({ id: 'b', brandName: 'bean  co', valueEstimate: 300, agreedOn: '2026-12-21' })
		const statuses = computeDisclosureStatuses([a, b], TODAY)
		expect(payerKeyOf(a)).toBe(payerKeyOf(b))
		expect(statuses.get('b')).toMatchObject({ overLine: true, dueDate: '2026-12-28', payerTotal12mo: 700 })
		// The earlier deal becomes reportable when the payer crosses the line.
		expect(statuses.get('a')).toMatchObject({ overLine: true, triggerDate: '2026-12-21', triggerSource: 'payer_total' })
	})

	it('uses payerName over brandName when set', () => {
		const a = deal({ id: 'a', brandName: 'Shoe A', payerName: 'Holding LLC', valueEstimate: 400, agreedOn: '2026-12-01' })
		const b = deal({ id: 'b', brandName: 'Shoe B', payerName: 'holding llc', valueEstimate: 400, agreedOn: '2026-12-21' })
		expect(computeDisclosureStatuses([a, b], TODAY).get('b')!.overLine).toBe(true)
	})

	it('drops amounts older than 12 months from the rolling total', () => {
		const old = deal({ id: 'old', valueEstimate: 500, agreedOn: '2025-12-01' })
		const fresh = deal({ id: 'new', valueEstimate: 500, agreedOn: '2026-12-21' })
		const statuses = computeDisclosureStatuses([old, fresh], TODAY)
		expect(statuses.get('new')!.overLine).toBe(false)
		expect(statuses.get('old')!.overLine).toBe(false)
	})

	it('counts value and payments once, adding only payments beyond the value', () => {
		const d = deal({
			valueEstimate: 500,
			agreedOn: '2026-11-02',
			payments: [
				{ date: '2026-11-10', amount: 300, currency: 'USD' },
				{ date: '2026-12-21', amount: 300, currency: 'USD' },
			],
		})
		const events = dealCompensationEvents(d)
		expect(events.map(e => e.amount)).toEqual([500, 0, 100])
		expect(rollingTotal(events, '2026-12-21')).toBe(600)
		const s = computeDisclosureStatuses([d], TODAY).get('deal-1')!
		expect(s).toMatchObject({ overLine: true, triggerDate: '2026-12-21', dueDate: '2026-12-28' })
	})

	it('treats payments with no agreed value as the amounts that count', () => {
		const d = deal({ payments: [{ date: '2026-12-21', amount: 650, currency: 'USD' }] })
		expect(computeDisclosureStatuses([d], TODAY).get('deal-1')!.state).toBe('due')
	})

	it('leaves dropped deals out of the totals', () => {
		const dropped = deal({ id: 'x', status: 'dropped', valueEstimate: 5000, agreedOn: '2026-12-21' })
		const small = deal({ id: 'y', valueEstimate: 100, agreedOn: '2026-12-21' })
		const statuses = computeDisclosureStatuses([dropped, small], TODAY)
		expect(statuses.get('x')!.state).toBe('not_required')
		expect(statuses.get('y')!.overLine).toBe(false)
	})

	it('ignores bad numbers and bad dates without throwing', () => {
		const d = deal({
			valueEstimate: Number.NaN,
			agreedOn: 'soon',
			payments: [{ date: 'x', amount: 1000, currency: 'USD' }, { date: '2026-12-21', amount: -5, currency: 'USD' }],
		})
		expect(computeDisclosureStatuses([d], TODAY).get('deal-1')!.state).toBe('not_required')
	})
})
