import { describe, expect, it } from 'vitest'
import { blastContactWarning, contactLine } from '../contact'
import { emptyProfile } from '../storage'
import { COMMITMENT_CHECKLIST, checklistProgress, duplicateOfficialVisits, sortVisits, upcomingVisits } from '../visits'
import type { Visit } from '../types'

const base = { ...emptyProfile(), stage: 'high_school' as const }

describe('contact line', () => {
	it('asks for missing info', () => {
		expect(contactLine(base, '2026-12-30').kind).toBe('needs_info')
		expect(contactLine({ ...base, sport: 'soccer' }, '2026-12-30').text).toMatch(/grad year/)
	})

	it('gives the date for the target division', () => {
		const l = contactLine({ ...base, sport: 'soccer', gradYear: 2029 }, '2026-12-30')
		expect(l).toMatchObject({ kind: 'date', date: '2027-06-15', reached: false })
		expect(l.text).toBe('NCAA Division I coaches can reply to you from June 15, 2027.')
		expect(contactLine({ ...base, sport: 'soccer', gradYear: 2028 }, '2026-12-30')).toMatchObject({ reached: true })
	})

	it('says few limits for D3 and NAIA', () => {
		expect(contactLine({ ...base, sport: 'soccer', targetDivision: 'NAIA' }, '2026-12-30').kind).toBe('few_limits')
	})
})

describe('blast warning', () => {
	it('warns before the date and never after it', () => {
		const w = blastContactWarning({ ...base, sport: 'football', gradYear: 2029 }, '2026-12-30')
		expect(w).toMatch(/until September 1, 2027/)
		expect(w).toMatch(/You can still send this/)
		expect(blastContactWarning({ ...base, sport: 'football', gradYear: 2029 }, '2027-09-01')).toBeNull()
	})

	it('stays quiet without info, for few-limit levels and for college athletes', () => {
		expect(blastContactWarning(base, '2026-12-30')).toBeNull()
		expect(blastContactWarning({ ...base, sport: 'soccer', gradYear: 2030, targetDivision: 'D3' }, '2026-12-30')).toBeNull()
		expect(blastContactWarning({ ...base, stage: 'college', sport: 'soccer', gradYear: 2030 }, '2026-12-30')).toBeNull()
	})
})

function visit(patch: Partial<Visit>): Visit {
	return { id: 'v', school: 'A', kind: 'unofficial', date: '', whoGoing: '', questions: '', learned: '', createdAt: '2026-12-01', updatedAt: '', ...patch }
}

describe('visits and checklist', () => {
	it('sorts by date with undated visits last', () => {
		const sorted = sortVisits([
			visit({ id: 'c', date: '' }),
			visit({ id: 'b', date: '2027-02-01' }),
			visit({ id: 'a', date: '2027-01-10' }),
		])
		expect(sorted.map(v => v.id)).toEqual(['a', 'b', 'c'])
		expect(upcomingVisits(sorted, '2027-01-15').map(v => v.id)).toEqual(['b'])
	})

	it('flags a second official visit to the same school', () => {
		expect(
			duplicateOfficialVisits([
				visit({ id: '1', school: 'State U', kind: 'official' }),
				visit({ id: '2', school: ' state  u ', kind: 'official' }),
				visit({ id: '3', school: 'State U', kind: 'unofficial' }),
				visit({ id: '4', school: 'Tech', kind: 'official' }),
			])
		).toEqual(['State U'])
	})

	it('counts checklist progress', () => {
		expect(checklistProgress({ medical: true, academics: true, bogus: true })).toEqual({ done: 2, total: COMMITMENT_CHECKLIST.length })
		expect(COMMITMENT_CHECKLIST.some(i => i.id === 'parent_review')).toBe(true)
	})
})
