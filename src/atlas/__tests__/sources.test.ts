import { describe, it, expect } from 'vitest'
import { dealTypesOf, inferOrgType, orgTypeOf } from '../orgTypes'
import { entitySourceLinks, sponsorSourceGroups } from '../sources'
import { SAMPLE_ATLAS } from '../sample'

describe('who is paying', () => {
	it('reads the type of group from its category and name', () => {
		expect(inferOrgType({ kind: 'business', category: 'Booster club', name: 'X' })).toBe('booster')
		expect(inferOrgType({ kind: 'business', category: 'Nonprofit', name: 'X' })).toBe('nonprofit')
		expect(inferOrgType({ kind: 'business', category: '', name: 'Lone Star NIL Collective' })).toBe('collective')
		expect(inferOrgType({ kind: 'business', category: 'Restaurant', name: 'Tacos', level: 'Local' })).toBe('local-business')
		expect(inferOrgType({ kind: 'business', category: 'Apparel', name: 'Big Co', level: 'National' })).toBe('brand')
		expect(inferOrgType({ kind: 'school', name: 'Any' })).toBe('school')
	})

	it('covers every kind of group in the examples', () => {
		const kinds = new Set(SAMPLE_ATLAS.map(orgTypeOf))
		for (const k of ['brand', 'nonprofit', 'booster', 'alumni', 'collective', 'local-business', 'open-call', 'event', 'school']) expect(kinds.has(k as never)).toBe(true)
		expect(SAMPLE_ATLAS[6].name).toBe('Oregon Ducks')
		expect(dealTypesOf(SAMPLE_ATLAS.find(e => e.orgType === 'nonprofit')!)).toContain('Spokesperson')
	})
})

describe('sponsor searches', () => {
	it('builds search links for local, community, school and open-call sources', () => {
		const groups = sponsorSourceGroups({ area: 'Eugene, OR', school: 'University of Oregon', sport: 'Track' })
		expect(groups.map(g => g.id)).toEqual(['local', 'community', 'school', 'open-calls'])
		const all = groups.flatMap(g => g.links)
		expect(all.every(l => l.href.startsWith('https://'))).toBe(true)
		const labels = all.map(l => l.label)
		for (const l of ['Yelp', 'SBA small business search', 'Nonprofit Explorer', 'Booster club', 'Alumni association', 'NIL collective', 'Indeed', 'LinkedIn Jobs']) expect(labels).toContain(l)
		expect(all.find(l => l.label === 'Nonprofit Explorer')!.href).toContain('state%5Bid%5D=OR')
		expect(all.find(l => l.label === 'Booster club')!.href).toContain(encodeURIComponent('"University of Oregon" booster club'))
	})

	it('gives nonprofits their filings and businesses their reviews', () => {
		const np = entitySourceLinks(SAMPLE_ATLAS.find(e => e.orgType === 'nonprofit')!).map(l => l.label)
		expect(np).toContain('Nonprofit Explorer')
		expect(np).not.toContain('Yelp')
		const biz = entitySourceLinks(SAMPLE_ATLAS[0]).map(l => l.label)
		expect(biz).toContain('Yelp')
	})
})
