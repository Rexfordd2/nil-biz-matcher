import { describe, expect, it } from 'vitest'
import { emptyOfferInput } from '../offers'
import {
	DESK_STORAGE_KEY,
	clearDeskStore,
	deskOps,
	emptyDeskStore,
	loadDeskStore,
	memoryAdapter,
	normalizeDeskStore,
	saveDeskStore,
} from '../storage'

const NOW = '2026-12-30T12:00:00.000Z'

describe('recruiting desk storage', () => {
	it('uses its own versioned key, separate from recruiting v2', () => {
		expect(DESK_STORAGE_KEY).toBe('recruiting_desk.store.v1')
	})

	it('round-trips through an adapter and clears', () => {
		const a = memoryAdapter()
		let s = emptyDeskStore()
		s = deskOps.setProfile(s, { gradYear: 2028, sport: 'soccer', stage: 'high_school' })
		s = deskOps.addOffer(s, { ...emptyOfferInput('Soccer'), school: 'State U' }, NOW, 'offer_1')
		saveDeskStore(s, a)
		const back = loadDeskStore(a)
		expect(back.profile.gradYear).toBe(2028)
		expect(back.offers[0].school).toBe('State U')
		expect(back.compareIds).toEqual(['offer_1'])
		clearDeskStore(a)
		expect(loadDeskStore(a)).toEqual(emptyDeskStore())
	})

	it('survives corrupt or partial data', () => {
		expect(loadDeskStore(memoryAdapter('{not json'))).toEqual(emptyDeskStore())
		const s = normalizeDeskStore({
			profile: { gradYear: '2028', sport: 'curling', targetDivision: 'D9', seasonsUsed: 9 },
			offers: [{ id: 'x', school: 'A', scholarshipPercent: 140, costOfAttendance: -5, division: 'Mars' }, null],
			compareIds: ['x', 'gone'],
			visits: [{ id: 'v', kind: 'weird' }],
		})
		expect(s.profile.gradYear).toBeNull()
		expect(s.profile.sport).toBeNull()
		expect(s.profile.targetDivision).toBe('D1')
		expect(s.profile.seasonsUsed).toBe(4)
		expect(s.offers[0].scholarshipPercent).toBe(100)
		expect(s.offers[0].costOfAttendance).toBe(0)
		expect(s.offers[0].division).toBe('Other')
		expect(s.compareIds).toEqual(['x'])
		expect(s.visits[0].kind).toBe('unofficial')
	})

	it('limits comparison to four offers', () => {
		let s = emptyDeskStore()
		for (let i = 1; i <= 5; i++) s = deskOps.addOffer(s, { ...emptyOfferInput(), school: `S${i}` }, NOW, `o${i}`)
		expect(s.compareIds).toEqual(['o1', 'o2', 'o3', 'o4'])
		expect(deskOps.toggleCompare(s, 'o5').compareIds).toHaveLength(4)
		s = deskOps.toggleCompare(s, 'o1')
		s = deskOps.toggleCompare(s, 'o5')
		expect(s.compareIds).toEqual(['o2', 'o3', 'o4', 'o5'])
		s = deskOps.removeOffer(s, 'o5')
		expect(s.compareIds).toEqual(['o2', 'o3', 'o4'])
	})

	it('adds, updates and removes visits and checklist items', () => {
		let s = deskOps.addVisit(
			emptyDeskStore(),
			{ school: 'State U', kind: 'official', date: '2027-01-10', whoGoing: 'Me and a parent', questions: '', learned: '' },
			NOW,
			'v1'
		)
		s = deskOps.updateVisit(s, 'v1', { learned: 'Great academics' }, NOW)
		expect(s.visits[0].learned).toBe('Great academics')
		s = deskOps.setChecklistItem(s, 'medical', true)
		expect(s.checklist.medical).toBe(true)
		expect(deskOps.removeVisit(s, 'v1').visits).toHaveLength(0)
	})
})
