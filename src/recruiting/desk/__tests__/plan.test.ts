import { describe, expect, it } from 'vitest'
import { emptyOfferInput } from '../offers'
import { buildRecruitingPlan, planOffers } from '../plan'
import { deskOps, emptyDeskStore } from '../storage'
import type { RecruitingV2Contact } from '../../v2/types'

const NOW = '2026-12-30T00:00:00.000Z'

function contact(name: string, starred: boolean): RecruitingV2Contact {
	return { placeId: name, starred, status: 'Shortlisted', notes: '', lastContactedAt: null, createdAt: NOW, updatedAt: NOW, place: { name } }
}

describe('recruiting plan data', () => {
	it('gathers name, sport, grad year, contact line, shortlist, visits and offers', () => {
		let store = deskOps.setProfile(emptyDeskStore(), { stage: 'high_school', gradYear: 2028, sport: 'volleyball' })
		store = deskOps.addOffer(store, { ...emptyOfferInput(), school: 'State U', costOfAttendance: 40000, scholarshipPercent: 50 }, NOW, 'o1')
		store = deskOps.addVisit(store, { school: 'State U', kind: 'official', date: '2027-01-10', whoGoing: '', questions: '', learned: '' }, NOW, 'v1')
		const plan = buildRecruitingPlan({
			store,
			athleteName: 'Jordan Example',
			shortlist: [contact('State U', true), contact('Not starred', false)],
			today: '2026-12-30',
		})
		expect(plan.athleteName).toBe('Jordan Example')
		expect(plan.sportLabel).toBe('Volleyball')
		expect(plan.gradYear).toBe('2028')
		expect(plan.contactText).toContain('June 15, 2026')
		expect(plan.shortlist.map(s => s.name)).toEqual(['State U'])
		expect(plan.visits).toHaveLength(1)
		expect(plan.offers[0].value.firstYear.promised).toBe(20000)
		expect(plan.isMinorLikely).toBe(true)
		expect(plan.rulesCheckedOn).toBe('December 30, 2026')
	})

	it('keeps the shortlist short enough for one or two pages', () => {
		const many = Array.from({ length: 15 }, (_, i) => contact(`P${i}`, true))
		const plan = buildRecruitingPlan({ store: emptyDeskStore(), shortlist: many, today: '2026-12-30' })
		expect(plan.shortlist).toHaveLength(12)
		expect(plan.shortlistMore).toBe(3)
	})

	it('falls back to the profile sport name and all offers', () => {
		let store = emptyDeskStore()
		for (let i = 1; i <= 5; i++) store = deskOps.addOffer(store, { ...emptyOfferInput(), school: `S${i}` }, NOW, `o${i}`)
		store = { ...store, compareIds: [] }
		expect(planOffers(store)).toHaveLength(4)
		const plan = buildRecruitingPlan({ store, profileSportName: 'Wrestling', shortlist: [], today: '2026-12-30' })
		expect(plan.sportLabel).toBe('Wrestling')
		expect(plan.athleteName).toBe('Athlete')
		expect(plan.gradYear).toBe('Not set')
	})
})
