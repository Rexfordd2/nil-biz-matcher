import { describe, it, expect } from 'vitest'
import { displayDomain, mergeSocials, parseSocial, safeHref } from '../links'
import { fromBusiness, fromProgram, fromRecruitingContact } from '../adapters'
import { sanitizePreview } from '../previewClient'
import { SAMPLE_ATLAS } from '../sample'
import { monogram, safeColor } from '../visuals'
import type { Business } from '../../types'

describe('atlas links', () => {
	it('keeps only web links', () => {
		expect(safeHref('example.com')).toBe('https://example.com/')
		expect(safeHref('javascript:alert(1)')).toBeUndefined()
		expect(safeHref('data:text/html,hi')).toBeUndefined()
		expect(safeHref('https://user:pw@example.com')).toBeUndefined()
		expect(safeHref('localhost')).toBeUndefined()
		expect(displayDomain('https://www.gatorade.com/x')).toBe('gatorade.com')
	})

	it('reads social links and handles', () => {
		expect(parseSocial('https://instagram.com/brand')).toMatchObject({ platform: 'instagram', handle: '@brand' })
		expect(parseSocial('@brand', 'Instagram')).toMatchObject({ platform: 'instagram', url: 'https://www.instagram.com/brand' })
		expect(parseSocial('@brand', 'twitter')?.platform).toBe('x')
		expect(parseSocial('@br and', 'instagram')?.url).toBeUndefined()
		expect(mergeSocials([{ platform: 'x', url: 'https://x.com/a' }], [{ platform: 'x', url: 'https://x.com/b' }])).toHaveLength(1)
	})
})

describe('atlas adapters', () => {
	const biz: Business = {
		id: 'b1',
		name: 'Corner Cafe',
		location: 'Austin, TX',
		website: 'cornercafe.example',
		description: 'Coffee',
		category: 'Cafe',
		level: 'LOCAL',
		coordinates: { latitude: 30.27, longitude: -97.74 },
		socialHandles: [{ platform: 'instagram', handle: '@cornercafe' }],
		match: { brandAlignment: 80, audienceOverlap: 70, practicalIntegration: 90, score: 82.4, rating: 'GOOD FIT', explanation: '', pros: ['Local audience'], cons: ['Small budget'], recommendedLevels: ['LOCAL'] },
		createdAt: 1,
	}

	it('shapes a saved business with its fit read', () => {
		const e = fromBusiness(biz)
		expect(e).toMatchObject({ kind: 'business', website: 'https://cornercafe.example/', lat: 30.27, lng: -97.74, fitLabel: 'Good fit · 82', fitTone: 'positive' })
		expect(e.socials[0]).toMatchObject({ platform: 'instagram', handle: '@cornercafe' })
		expect(e.signals.map(s => s.tone)).toEqual(['positive', 'caution'])
	})

	it('drops a bad map spot and unsafe links', () => {
		const e = fromBusiness({ ...biz, coordinates: { latitude: 0, longitude: 0 }, website: 'javascript:alert(1)', url: undefined })
		expect(e.lat).toBeUndefined()
		expect(e.website).toBeUndefined()
	})

	it('shapes recruiting contacts and programs as schools', () => {
		const c = fromRecruitingContact({ placeId: 'p1', starred: true, status: 'FollowUp', notes: 'private note', lastContactedAt: null, createdAt: '', updatedAt: '', place: { name: 'State U', location: { lat: 40, lng: -83 } } })
		expect(c).toMatchObject({ kind: 'school', lat: 40, status: 'Follow up' })
		expect(JSON.stringify(c)).not.toContain('private note')
		const p = fromProgram({ id: 'x', name: 'State U Track', sport: 'Track', level: 'NCAA_D1', type: 'college', teamSiteUrl: 'https://stateu.example', location: { city: 'Columbus', stateOrRegion: 'OH' } })
		expect(p).toMatchObject({ kind: 'school', level: 'NCAA D1', place: 'Columbus, OH', website: 'https://stateu.example/' })
	})

	it('sample entries have https sites (made-up examples have none) and map spots', () => {
		for (const e of SAMPLE_ATLAS) {
			expect(e.source).toBe('sample')
			if (e.name.startsWith('Example:')) expect(e.website).toBeUndefined()
			else expect(e.website).toMatch(/^https:\/\//)
			expect(typeof e.lat).toBe('number')
			expect(e.signals).toHaveLength(0)
		}
	})
})

describe('preview answers', () => {
	it('keeps safe fields and drops unsafe links', () => {
		const p = sanitizePreview({
			ok: true,
			finalUrl: 'https://brand.example/',
			title: 'Brand',
			image: 'javascript:alert(1)',
			icon: 'https://brand.example/i.png',
			themeColor: 'red;background:url(x)',
			embeddable: true,
			socials: [{ platform: 'instagram', url: 'https://instagram.com/brand' }, { platform: 'x', url: 'javascript:1' }],
			posts: [{ title: 'News', url: 'https://brand.example/n' }, { title: 'Bad', url: 'data:text/html,x' }],
		})
		expect(p).toMatchObject({ finalUrl: 'https://brand.example/', title: 'Brand', icon: 'https://brand.example/i.png', embeddable: true })
		expect(p?.image).toBeUndefined()
		expect(p?.themeColor).toBeUndefined()
		expect(p?.socials).toHaveLength(1)
		expect(p?.posts).toHaveLength(1)
		expect(sanitizePreview({ ok: false })).toBeNull()
	})

	it('makes stable art helpers', () => {
		expect(monogram('The Ohio State University')).toBe('OS')
		expect(safeColor('#fff')).toBe('#fff')
		expect(safeColor('url(x)')).toBeUndefined()
	})
})
