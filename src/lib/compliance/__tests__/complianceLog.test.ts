import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import { buildComplianceLog, complianceLogFileName, complianceLogToCsv, dateRangeLabel, dealInYear } from '../complianceLog'
import { deal } from './fixtures'

const TODAY = '2026-12-23'

describe('compliance log export', () => {
	const deals = [
		deal({
			id: 'a',
			title: 'Coffee posts',
			valueEstimate: 800,
			agreedOn: '2026-12-21',
			reviewStatus: 'submitted',
			reportedToSchool: true,
			disclosureReference: 'NILGO-123',
			payments: [
				{ date: '2026-12-22', amount: 400, currency: 'USD' },
				{ date: '2026-12-22', amount: 150, currency: 'USD', kind: 'in_kind', incomeCategory: 'services' },
			],
		}),
		deal({ id: 'b', title: 'Camp', brandName: 'Gym', valueEstimate: 200, agreedOn: '2025-06-01' }),
		deal({ id: 'c', title: 'Idea', brandName: '=HYPERLINK("x")' }),
		deal({ id: 'd', title: 'Dropped', status: 'dropped', valueEstimate: 5000, agreedOn: '2026-01-01' }),
	]

	it('makes one row per payment and one row for a deal with no payments', () => {
		const { rows } = buildComplianceLog(deals, 2026, TODAY)
		expect(rows.map(r => r.deal)).toEqual(['Coffee posts', 'Coffee posts', 'Idea'])
		expect(rows[0]).toMatchObject({
			payer: 'Bean Co',
			dateAgreed: '2026-12-21',
			amountUsd: 400,
			cashOrInKind: 'Cash',
			over600Line: 'Yes',
			disclosureDue: '2026-12-28',
			disclosureStatus: 'Due in 5 days',
			reviewStatus: 'Submitted',
			reportedToSchool: 'Yes',
			disclosureReference: 'NILGO-123',
		})
		expect(rows[1]).toMatchObject({ cashOrInKind: 'In-kind (fair market value)', incomeType: 'Services' })
		expect(rows[2]).toMatchObject({ amountUsd: '', paymentDate: '', reviewStatus: 'Not submitted' })
	})

	it('filters by year but keeps undated deals visible', () => {
		expect(dealInYear(deals[1], 2026)).toBe(false)
		expect(dealInYear(deals[1], 2025)).toBe(true)
		expect(dealInYear(deals[2], 2019)).toBe(true)
		expect(buildComplianceLog(deals, 'all', TODAY).rows).toHaveLength(4)
	})

	it('writes CSV with friendly headers and escapes formula-like cells', () => {
		const csv = complianceLogToCsv(buildComplianceLog(deals, 2026, TODAY).rows)
		const parsed = Papa.parse<string[]>(csv.trim())
		expect(parsed.data[0]).toContain('Disclosure due')
		expect(parsed.data[0]).toContain('Cash or in-kind')
		expect(parsed.data).toHaveLength(4)
		expect(csv).toContain(`'=HYPERLINK`)
	})

	it('names the file and the date range', () => {
		expect(complianceLogFileName('Jordan Lee!', 2026, TODAY)).toBe('nil-compliance-log-jordan-lee-2026-2026-12-23.csv')
		expect(complianceLogFileName(undefined, 'all', TODAY)).toBe('nil-compliance-log-athlete-all-years-2026-12-23.csv')
		expect(dateRangeLabel(2026, [])).toBe('Jan 1, 2026 to Dec 31, 2026')
		expect(dateRangeLabel('all', deals.slice(0, 2))).toBe('Jun 1, 2025 to Dec 22, 2026')
	})
})
