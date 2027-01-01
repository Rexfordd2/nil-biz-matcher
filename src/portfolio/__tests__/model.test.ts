import { describe, it, expect } from 'vitest'
import type { AthleteProfile } from '../../types'
import { collectForbiddenPublicProfileValues } from '../../lib/publicProfilePrivacy'
import { buildPortfolioModel, parseStatValue, safeImage } from '../model'
import { SAMPLE_PORTFOLIO_ATHLETE } from '../sampleAthlete'

function athleteWithSecrets(): AthleteProfile {
	return {
		...SAMPLE_PORTFOLIO_ATHLETE,
		location: 'Austin, TX',
		socialHandles: [{ platform: 'Instagram', handle: '@jordan', url: 'https://instagram.com/jordan' }],
		supportTeam: [{ role: 'head_coach', name: 'Coach Secret', email: 'coach.secret@example.com', phone: '555-0100' }],
		trustedCircle: [{ role: 'parent_guardian', name: 'Guardian Secret', relationship: 'Mother', email: 'guardian.secret@example.com', phone: '555-0199' }],
		academicProfile: { schoolName: 'Central High', gpaRange: '3_5_plus', advisorName: 'Advisor Secret', advisorEmail: 'advisor.secret@example.com', academicInterests: ['Engineering'] },
		availability: [{ label: 'Weekday evenings', days: ['Mon', 'Wed'], timeRange: '5–8pm' }],
		nil: {
			complianceContactEmail: 'compliance.secret@example.com',
			schoolNILPolicyUrl: 'https://example.com/nil-policy',
			associatedCollective: { name: 'Example Collective', contactName: 'Collective Contact Secret', contactEmail: 'collective.secret@example.com', notes: 'Private compliance note secret' },
		},
		risk: { incidents: [{ id: 'i1', athleteId: 'a', date: '2026-01-01', type: 'harassment', summary: 'Incident summary secret', actionsTaken: 'Actions secret', platformOrLocation: 'Platform secret' }], lastReputationScan: { notes: 'Scan notes secret' } },
	} as AthleteProfile
}

describe('portfolio page model', () => {
	it('never carries private values', () => {
		const a = athleteWithSecrets()
		const json = JSON.stringify(buildPortfolioModel(a, { minorsMode: false }))
		for (const secret of collectForbiddenPublicProfileValues(a)) expect(json).not.toContain(secret)
		expect(json).not.toContain('5–8pm')
		expect(json).toContain('Weekday evenings')
	})

	it("leaves off city and social links in minors' mode", () => {
		const m = buildPortfolioModel(athleteWithSecrets(), { minorsMode: true })
		expect(m.location).toBeUndefined()
		expect(m.socials.every(s => s.url === undefined)).toBe(true)
		expect(m.socials[0].handle).toBe('@jordan')
		const adult = buildPortfolioModel(athleteWithSecrets(), { minorsMode: false })
		expect(adult.location).toBe('Austin, TX')
		expect(adult.socials[0].url).toBe('https://instagram.com/jordan')
	})

	it('accepts only safe pictures and colors', () => {
		expect(safeImage('javascript:alert(1)')).toBeUndefined()
		expect(safeImage('http://example.com/a.png')).toBeUndefined()
		expect(safeImage('https://example.com/a.png')).toBe('https://example.com/a.png')
		expect(safeImage('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
		expect(safeImage('data:image/svg+xml;base64,AAAA')).toBeUndefined()
		const m = buildPortfolioModel({ ...SAMPLE_PORTFOLIO_ATHLETE, mediaKit: { heroImages: [], logos: [], brandColors: ['red; x', '#abc'], samplePosts: [] } }, { minorsMode: false })
		expect(m.accent).toBe('#aabbcc')
	})

	it('reads stat values for counting up', () => {
		expect(parseStatValue('10.31s')).toEqual({ prefix: undefined, count: 10.31, suffix: 's' })
		expect(parseStatValue('14')).toMatchObject({ count: 14 })
		expect(parseStatValue('Top 10 in state')).toEqual({})
	})
})
