import { describe, expect, it } from 'vitest'
import { daysBetween, formatIsoDate, isIsoDate, todayIso } from '../dates'

describe('desk dates', () => {
	it('validates calendar dates', () => {
		expect(isIsoDate('2026-06-15')).toBe(true)
		expect(isIsoDate('2027-02-29')).toBe(false)
		expect(isIsoDate('2028-02-29')).toBe(true)
		expect(isIsoDate('2026-13-01')).toBe(false)
		expect(isIsoDate('')).toBe(false)
	})

	it('counts days across months and years', () => {
		expect(daysBetween('2026-12-30', '2027-01-04')).toBe(5)
		expect(daysBetween('2027-01-04', '2026-12-30')).toBe(-5)
	})

	it('formats without the device time zone shifting the day', () => {
		expect(formatIsoDate('2026-06-15')).toBe('June 15, 2026')
		expect(todayIso(new Date(2026, 11, 30, 23, 59))).toBe('2026-12-30')
	})
})
