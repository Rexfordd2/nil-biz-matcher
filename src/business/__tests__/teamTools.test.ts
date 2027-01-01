import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { buildRateCard, engagementFactor, totalFollowers } from '../rateCard'
import { checkContract } from '../contractCheck'
import { cleanLink, cleanProspect, dueFollowUps, prospectsToCsv, type Prospect } from '../prospectBoard'
import { ROLE_TOOLS, ROLE_LABEL } from '../../components/team/TeamHub'
import { APP_ROUTES, PRIMARY_NAV, resolveAppPath } from '../../routes/appRoutes'
import { cleanTerm, formatEin, stateFromArea } from '../../atlas/nonprofits'
import { mapIrsRow, parseIrsCsv, stateFileUrl } from '../../../scripts/import-irs-eo-bmf.mjs'
import TeamHub from '../../components/team/TeamHub'

describe('rate card', () => {
	it('prices posts from followers, engagement, market and level', () => {
		const lines = buildRateCard({ followers: { instagram: 10_000 }, engagementPercent: 3, market: 'regional', level: 'high_school' })
		const ig = lines.find(l => l.id === 'post_instagram')!
		expect(ig.low).toBeGreaterThan(0)
		expect(ig.high).toBeGreaterThanOrEqual(ig.low)
		const national = buildRateCard({ followers: { instagram: 10_000 }, engagementPercent: 3, market: 'national', level: 'high_school' }).find(l => l.id === ig.id)!
		expect(national.high).toBeGreaterThan(ig.high)
		expect(lines.some(l => l.id === 'appearance')).toBe(true)
	})

	it('rewards higher engagement and adds up followers', () => {
		expect(engagementFactor(8)).toBeGreaterThan(engagementFactor(1))
		expect(totalFollowers({ instagram: 100, tiktok: 50 })).toBe(150)
	})
})

describe('contract check', () => {
	it('flags the terms families most need to ask about', () => {
		const text = 'The Company is granted exclusive, worldwide rights to use the Athlete\'s likeness in perpetuity. Payment will be made net 90. The Athlete agrees to indemnify and hold harmless the Company. This Agreement shall automatically renew for successive one-year terms.'
		const ids = checkContract({ text }).map(f => f.id)
		for (const id of ['perpetual', 'exclusive', 'worldwide', 'pay_timing', 'indemnify', 'auto_renew']) expect(ids).toContain(id)
	})

	it('puts high flags first, quotes the line, and warns when the athlete is a minor', () => {
		const flags = checkContract({ text: 'Payment due net 60. Rights granted in perpetuity for all uses of the name and image.', minor: true })
		expect(flags[0].level).toBe('high')
		expect(flags.find(f => f.id === 'perpetual')?.excerpt).toMatch(/perpetuity/)
		expect(flags.some(f => f.id === 'minor')).toBe(true)
	})
})

describe('prospect board', () => {
	it('keeps only https links and valid fields', () => {
		expect(cleanLink('javascript:alert(1)')).toBeUndefined()
		expect(cleanLink('http://x.com')).toBeUndefined()
		expect(cleanLink('https://athlete-ledger.vercel.app/p/abcdefghjk')).toContain('https://')
		const p = cleanProspect({ name: '  Jordan  ', gradYear: 1800, rating: 9, stage: 'weird', link: 'javascript:x' })!
		expect(p.name).toBe('Jordan')
		expect(p.gradYear).toBeUndefined()
		expect(p.rating).toBeUndefined()
		expect(p.stage).toBe('watching')
		expect(p.link).toBeUndefined()
		expect(cleanProspect({ name: '' })).toBeNull()
	})

	it('lists due follow-ups and writes a CSV that spreadsheets cannot run', () => {
		const list = [
			cleanProspect({ name: 'A', nextDate: '2027-01-01', stage: 'contacted' }),
			cleanProspect({ name: 'B', nextDate: '2027-02-01' }),
			cleanProspect({ name: 'C', nextDate: '2026-12-01', stage: 'passed' }),
			cleanProspect({ name: '=HYPERLINK("x")', notes: 'Said "yes", maybe' }),
		] as Prospect[]
		expect(dueFollowUps(list, '2027-01-05').map(p => p.name)).toEqual(['A'])
		const csv = prospectsToCsv(list)
		expect(csv.split('\n')[0]).toMatch(/^Name,Sport/)
		expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
		expect(csv).toContain('"Said ""yes"", maybe"')
	})
})

describe('Team Hub', () => {
	it('gives every role its tools, and every tool goes to a real page', () => {
		const paths = new Set(APP_ROUTES.map(r => r.path))
		for (const role of Object.keys(ROLE_LABEL) as (keyof typeof ROLE_TOOLS)[]) {
			expect(ROLE_TOOLS[role].length).toBeGreaterThan(2)
			for (const t of ROLE_TOOLS[role]) expect(paths.has(t.path)).toBe(true)
		}
	})

	it('is in the main menu and its pages resolve', () => {
		expect(PRIMARY_NAV.some(n => n.destination === 'team')).toBe(true)
		for (const p of ['/app/team', '/app/team/rate-card', '/app/team/contract-check', '/app/team/prospects', '/app/team/clients']) {
			const r = resolveAppPath(p)
			expect(r.known).toBe(true)
			expect(r.destination).toBe('team')
		}
	})

	it('renders the role picker', () => {
		const html = renderToStaticMarkup(createElement(TeamHub, { onNavigate: () => undefined }))
		expect(html).toContain('Parent or guardian')
		expect(html).toContain('Manager or agent')
	})
})

describe('IRS nonprofit import', () => {
	it('maps an IRS row and skips bad ones', () => {
		const row = mapIrsRow({ EIN: '123456789', NAME: 'Eugene Youth Soccer Club', CITY: 'Eugene', STATE: 'or', ZIP: '97401', NTEE_CD: 'n64', REVENUE_AMT: '250000' }, 'eo_or.csv')!
		expect(row.ein).toBe('123456789')
		expect(row.city).toBe('EUGENE')
		expect(row.state).toBe('OR')
		expect(row.ntee_code).toBe('N64')
		expect(row.revenue_amount).toBe(250000)
		expect(mapIrsRow({ EIN: 'abc', NAME: 'x' }, 'f')).toBeNull()
		expect(mapIrsRow({ EIN: '123456789', NAME: '' }, 'f')).toBeNull()
	})

	it('reads a CSV, drops repeats, and stops on a file with the wrong columns', () => {
		const csv = 'EIN,NAME,CITY,STATE\n123456789,A Club,Bend,OR\n123456789,A Club,Bend,OR\n987654321,B Fund,Salem,OR\n'
		expect(parseIrsCsv(csv, 'test')).toHaveLength(2)
		expect(() => parseIrsCsv('foo,bar\n1,2\n', 'test')).toThrow(/EIN and NAME/)
		expect(stateFileUrl('or')).toBe('https://www.irs.gov/pub/irs-soi/eo_or.csv')
		expect(() => stateFileUrl('ZZ')).toThrow()
	})

	it('cleans search words and reads the state from an area', () => {
		expect(cleanTerm('50%_off,(x)')).toBe('50 off x')
		expect(formatEin('123456789')).toBe('12-3456789')
		expect(stateFromArea('Eugene, or')).toBe('OR')
		expect(stateFromArea('Eugene')).toBeUndefined()
	})
})
