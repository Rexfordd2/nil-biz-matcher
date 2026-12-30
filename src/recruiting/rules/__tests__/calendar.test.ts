import { describe, expect, it } from 'vitest'
import {
	CONTACT_RULES,
	DIVISIONS,
	RULES_CHECKED_ON,
	findContactRule,
	firstContactDate,
	lookupContactDate,
	ruleSportFromName,
} from '../calendar'

describe('recruiting contact calendar', () => {
	it('records when the rules were checked and marks every entry to verify', () => {
		expect(RULES_CHECKED_ON).toBe('2026-12-30')
		expect(CONTACT_RULES.length).toBeGreaterThan(5)
		for (const r of CONTACT_RULES) {
			expect(r.verify).toBe(true)
			expect(r.sourceNote.length).toBeGreaterThan(10)
		}
	})

	it('has a default row for every division', () => {
		for (const d of DIVISIONS) {
			expect(CONTACT_RULES.some(r => r.division === d.id && r.sport === 'other')).toBe(true)
		}
	})

	it('works out dates from the grad year', () => {
		expect(firstContactDate('june15AfterSophomore', 2028)).toBe('2026-06-15')
		expect(firstContactDate('sept1Junior', 2028)).toBe('2026-09-01')
		expect(firstContactDate('jan1Sophomore', 2028)).toBe('2026-01-01')
		expect(firstContactDate('fewLimits', 2028)).toBeNull()
	})

	it('uses a sport row before the division default', () => {
		expect(findContactRule('D1', 'football')?.kind).toBe('sept1Junior')
		expect(findContactRule('D1', 'soccer')?.kind).toBe('june15AfterSophomore')
		expect(findContactRule('D2', 'football')?.kind).toBe('june15AfterSophomore')
		expect(findContactRule('D3', 'football')?.kind).toBe('fewLimits')
		expect(findContactRule('NAIA', 'softball')?.kind).toBe('fewLimits')
	})

	it('looks up the date, and needs a grad year unless the level has few limits', () => {
		expect(lookupContactDate('D1', 'mens_basketball', 2029)?.date).toBe('2027-06-15')
		expect(lookupContactDate('D1', 'softball', 2029)?.date).toBe('2027-09-01')
		expect(lookupContactDate('D1', 'soccer', null)).toBeNull()
		expect(lookupContactDate('NAIA', 'soccer', null)?.date).toBeNull()
	})

	it('maps profile sport names without guessing men or women', () => {
		expect(ruleSportFromName('Football')).toBe('football')
		expect(ruleSportFromName("Women's Basketball")).toBe('womens_basketball')
		expect(ruleSportFromName("Men's basketball")).toBe('mens_basketball')
		expect(ruleSportFromName('Basketball')).toBeNull()
		expect(ruleSportFromName("Women's ice hockey")).toBe('other')
		expect(ruleSportFromName('Track & Field')).toBe('track_cross_country')
		expect(ruleSportFromName('Wrestling')).toBe('other')
		expect(ruleSportFromName('')).toBeNull()
	})
})
