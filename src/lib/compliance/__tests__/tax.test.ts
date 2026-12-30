import { describe, expect, it } from 'vitest'
import { clampPercent, computeTaxSummary, quarterlyDatesFor, yearsWithIncome } from '../tax'
import { form1099ThresholdFor } from '../nilRules'
import { deal } from './fixtures'

describe('tax set-aside and 1099 tracker', () => {
	const deals = [
		deal({
			id: 'a',
			brandName: 'Bean Co',
			payments: [
				{ date: '2026-03-01', amount: 400, currency: 'USD', incomeCategory: 'services' },
				{ date: '2026-09-01', amount: 300, currency: 'USD', kind: 'in_kind', incomeCategory: 'services' },
				{ date: '2025-12-31', amount: 999, currency: 'USD' },
			],
		}),
		deal({ id: 'b', brandName: 'Shoe Co', payments: [{ date: '2026-05-01', amount: 500, currency: 'USD', incomeCategory: 'royalty_licensing' }] }),
		deal({ id: 'c', brandName: 'Abroad Ltd', payerOutsideUS: true, payments: [{ date: '2026-06-01', amount: 2000, currency: 'USD' }] }),
		deal({ id: 'd', brandName: 'Gone', status: 'dropped', payments: [{ date: '2026-06-01', amount: 2000, currency: 'USD' }] }),
	]

	it('totals the year, splitting cash and in-kind at fair market value', () => {
		const s = computeTaxSummary(deals, 2026)
		expect(s.totalIncome).toBe(3200)
		expect(s.cash).toBe(2900)
		expect(s.inKind).toBe(300)
		expect(s.services).toBe(700)
		expect(s.royaltyLicensing).toBe(500)
		expect(s.uncategorized).toBe(2000)
	})

	it('suggests a 25% set-aside by default and accepts a custom percent', () => {
		expect(computeTaxSummary(deals, 2026).suggestedSetAside).toBe(800)
		expect(computeTaxSummary(deals, 2026, 30).suggestedSetAside).toBe(960)
		expect(clampPercent(150)).toBe(100)
		expect(clampPercent(-1)).toBe(0)
		expect(clampPercent('abc')).toBe(25)
	})

	it('uses the $2,000 1099 line for 2026 payments and $600 before 2026', () => {
		expect(form1099ThresholdFor(2025)).toBe(600)
		expect(form1099ThresholdFor(2026)).toBe(2000)
		expect(form1099ThresholdFor(2027)).toBe(2000)
		const bean2026 = computeTaxSummary(deals, 2026).payers.find(p => p.payerName === 'Bean Co')!
		expect(bean2026).toMatchObject({ total: 700, likely1099: false })
		const bean2025 = computeTaxSummary(deals, 2025).payers.find(p => p.payerName === 'Bean Co')!
		expect(bean2025).toMatchObject({ total: 999, likely1099: true })
		const big = computeTaxSummary(
			[deal({ id: 'e', brandName: 'Big Co', payments: [{ date: '2026-02-01', amount: 2000, currency: 'USD', incomeCategory: 'services' }] })],
			2026
		).payers[0]
		expect(big).toMatchObject({ likely1099: true, likelyForm: '1099-NEC' })
	})

	it('lists which payers usually send a 1099', () => {
		const payers = computeTaxSummary(deals, 2026).payers
		const bean = payers.find(p => p.payerName === 'Bean Co')!
		expect(bean).toMatchObject({ total: 700, likely1099: false, inKind: 300 })
		expect(payers.find(p => p.payerName === 'Shoe Co')!.likely1099).toBe(false)
		const abroad = payers.find(p => p.payerName === 'Abroad Ltd')!
		expect(abroad).toMatchObject({ outsideUS: true, likely1099: false })
		expect(payers.find(p => p.payerName === 'Gone')).toBeUndefined()
	})

	it('gives the federal quarterly estimate dates, the last in January of the next year', () => {
		expect(quarterlyDatesFor(2026).map(q => q.date)).toEqual(['2026-04-15', '2026-06-15', '2026-09-15', '2027-01-15'])
		expect(computeTaxSummary(deals, 2026, 25, '2026-12-30').nextQuarterlyDate?.date).toBe('2027-01-15')
		expect(computeTaxSummary(deals, 2026, 25, '2027-02-01').nextQuarterlyDate).toBeUndefined()
	})

	it('lists years with income, newest first, always including this year', () => {
		expect(yearsWithIncome(deals, 2027)).toEqual([2027, 2026, 2025])
	})
})
