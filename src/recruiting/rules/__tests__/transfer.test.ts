import { describe, expect, it } from 'vitest'
import {
	FEDERAL_TRANSFER_BILL,
	TRANSFER_WINDOWS,
	activeTransferAlerts,
	eligibilityClock,
	transferWindowStatus,
} from '../transfer'

const football = TRANSFER_WINDOWS.find(w => w.id === 'football-fbs-fcs-2027')!

describe('transfer windows', () => {
	it('has the single FBS/FCS football window Jan 4 to Feb 8, 2027', () => {
		expect(football.start).toBe('2027-01-04')
		expect(football.end).toBe('2027-02-08')
	})

	it('reports later, soon, open and closed', () => {
		expect(transferWindowStatus(football, '2026-11-01')).toEqual({ state: 'later', daysUntil: 64 })
		expect(transferWindowStatus(football, '2026-12-30')).toEqual({ state: 'soon', daysUntil: 5 })
		expect(transferWindowStatus(football, '2026-12-05')).toEqual({ state: 'soon', daysUntil: 30 })
		expect(transferWindowStatus(football, '2027-01-04')).toEqual({ state: 'open', daysLeft: 35 })
		expect(transferWindowStatus(football, '2027-02-08')).toEqual({ state: 'open', daysLeft: 0 })
		expect(transferWindowStatus(football, '2027-02-09')).toEqual({ state: 'closed' })
	})

	it('alerts only when a window is open or within 30 days', () => {
		expect(activeTransferAlerts('2026-12-04')).toHaveLength(0)
		const soon = activeTransferAlerts('2026-12-30')
		expect(soon).toHaveLength(1)
		expect(soon[0].message).toContain('opens January 4, 2027 (in 5 days)')
		expect(activeTransferAlerts('2027-01-20')[0].message).toContain('open until February 8, 2027')
		expect(activeTransferAlerts('2027-03-01')).toHaveLength(0)
	})

	it('keeps the federal bill labelled pending', () => {
		expect(FEDERAL_TRANSFER_BILL.status).toBe('pending')
		expect(FEDERAL_TRANSFER_BILL.text).toMatch(/not confirmed/)
	})
})

describe('eligibility clock', () => {
	it('gives five academic years from a fall start', () => {
		const c = eligibilityClock(2024, 'fall', 2, '2026-12-30')!
		expect(c.lastAcademicYear).toBe('2028-29')
		expect(c.endsAround).toBe('the end of spring 2029')
		expect(c.yearsRemaining).toBe(3)
		expect(c.seasonsRemaining).toBe(2)
	})

	it('counts a spring start from the academic year it falls in', () => {
		expect(eligibilityClock(2025, 'spring', 0, '2026-12-30')!.lastAcademicYear).toBe('2028-29')
	})

	it('caps seasons by years left and rejects bad years', () => {
		const c = eligibilityClock(2022, 'fall', 1, '2026-12-30')!
		expect(c.yearsRemaining).toBe(1)
		expect(c.seasonsRemaining).toBe(1)
		expect(eligibilityClock(2018, 'fall', 0, '2026-12-30')!.yearsRemaining).toBe(0)
		expect(eligibilityClock(NaN, 'fall', 0, '2026-12-30')).toBeNull()
	})
})
