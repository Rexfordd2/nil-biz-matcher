import { describe, expect, it } from 'vitest'
import { aidPerYear, emptyOfferInput, formatUsd, offerValue, offerWarnings, offersToCsv } from '../offers'
import type { Offer } from '../types'

function offer(patch: Partial<Offer> = {}): Offer {
	return { ...emptyOfferInput('Soccer'), id: 'o1', school: 'State U', createdAt: '', updatedAt: '', ...patch }
}

describe('offer value', () => {
	it('works out aid from scholarship percent and cost of attendance', () => {
		expect(aidPerYear({ costOfAttendance: 60000, scholarshipPercent: 50 })).toBe(30000)
		expect(aidPerYear({ costOfAttendance: 60000, scholarshipPercent: 150 })).toBe(60000)
	})

	it('splits promised money from estimated NIL across the agreement', () => {
		const v = offerValue(
			offer({ costOfAttendance: 50000, scholarshipPercent: 100, contractYears: 4, revenueSharePerYear: 20000, revenueShareYears: 2, nilEstimatePerYear: 5000 })
		)
		expect(v.years).toBe(4)
		expect(v.firstYear).toMatchObject({ aid: 50000, revenueShare: 20000, promised: 70000, estimated: 5000, total: 75000 })
		expect(v.schedule[2]).toMatchObject({ aid: 50000, revenueShare: 0, promised: 50000 })
		expect(v.totalPromised).toBe(240000)
		expect(v.totalEstimated).toBe(20000)
		expect(v.total).toBe(260000)
		expect(v.promisedShare).toBeCloseTo(240000 / 260000)
	})

	it('counts one year of aid when no length is set, and extends for longer revenue share', () => {
		expect(offerValue(offer({ costOfAttendance: 40000, scholarshipPercent: 25, contractYears: 0 })).totalPromised).toBe(10000)
		const v = offerValue(offer({ contractYears: 1, costOfAttendance: 10000, scholarshipPercent: 100, revenueSharePerYear: 1000, revenueShareYears: 3 }))
		expect(v.years).toBe(3)
		expect(v.totalPromised).toBe(13000)
	})

	it('treats an empty offer as zero', () => {
		const v = offerValue(offer())
		expect(v.total).toBe(0)
		expect(v.promisedShare).toBe(0)
	})
})

describe('offer warnings', () => {
	it('flags revenue share, buyouts, NIL and roster spot', () => {
		const w = offerWarnings(offer({ revenueSharePerYear: 10000, buyoutTerms: 'Repay if transfer in year 1', nilEstimatePerYear: 2000 }))
		expect(w.join(' ')).toMatch(/parent, guardian or adviser/)
		expect(w.join(' ')).toMatch(/Buyout or repayment/)
		expect(w.join(' ')).toMatch(/not a guarantee/)
		expect(w.join(' ')).toMatch(/Roster spot not confirmed/)
	})

	it('notes revenue share outside Division I and a missing length', () => {
		const w = offerWarnings(offer({ division: 'D2', revenueSharePerYear: 1000, rosterSpotGuaranteed: 'yes', contractYears: 0 }))
		expect(w.join(' ')).toMatch(/Division I arrangement/)
		expect(w.join(' ')).toMatch(/length not set/)
		expect(offerWarnings(offer({ rosterSpotGuaranteed: 'yes' }))).toEqual([])
	})
})

describe('offer CSV', () => {
	it('has a header, totals and guards spreadsheet formulas', () => {
		const csv = offersToCsv([
			offer({ costOfAttendance: 50000, scholarshipPercent: 50, contractYears: 2, notes: '=HYPERLINK("x")' }),
		])
		const [header, row] = csv.split(/\r?\n/)
		expect(header.split(',')).toContain('total_promised')
		expect(row).toContain('State U')
		expect(row).toContain('50000')
		expect(row).toContain(`'=HYPERLINK`)
	})

	it('formats dollars', () => {
		expect(formatUsd(20500000)).toBe('$20,500,000')
	})
})
