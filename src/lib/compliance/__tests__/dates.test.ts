import { describe, expect, it } from 'vitest'
import { addBusinessDays, addDays, daysBetween, formatDate, isIsoDate, isWeekend, localToday } from '../dates'

describe('compliance dates', () => {
	it('adds 5 business days, skipping weekends and not counting the start day', () => {
		expect(addBusinessDays('2026-12-21', 5)).toBe('2026-12-28') // Mon -> next Mon
		expect(addBusinessDays('2026-12-25', 5)).toBe('2027-01-01') // Fri -> next Fri (no holiday calendar)
		expect(addBusinessDays('2026-12-26', 5)).toBe('2027-01-01') // Sat -> Fri
		expect(addBusinessDays('2026-12-24', 5)).toBe('2026-12-31') // Thu -> next Thu
		expect(addBusinessDays('2026-12-21', 0)).toBe('2026-12-21')
	})

	it('handles month and leap-year edges', () => {
		expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
		expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
		expect(addDays('2026-12-31', -365)).toBe('2025-12-31')
	})

	it('counts calendar days between dates', () => {
		expect(daysBetween('2026-12-30', '2027-01-04')).toBe(5)
		expect(daysBetween('2026-12-30', '2026-12-28')).toBe(-2)
		expect(daysBetween('2026-12-30', '2026-12-30')).toBe(0)
	})

	it('validates and formats ISO dates', () => {
		expect(isIsoDate('2026-12-30')).toBe(true)
		expect(isIsoDate('2026-02-30')).toBe(false)
		expect(isIsoDate('12/30/2026')).toBe(false)
		expect(isIsoDate(undefined)).toBe(false)
		expect(formatDate('2026-12-30')).toBe('Dec 30, 2026')
		expect(formatDate('nope')).toBe('')
		expect(isWeekend('2026-12-26')).toBe(true)
		expect(isWeekend('2026-12-28')).toBe(false)
	})

	it('reads today in local time', () => {
		expect(localToday(new Date(2026, 11, 30, 23, 59))).toBe('2026-12-30')
	})
})
