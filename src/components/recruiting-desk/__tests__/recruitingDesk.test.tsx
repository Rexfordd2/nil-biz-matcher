import { afterEach, describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import RecruitingDesk from '../RecruitingDesk'
import RecruitingSubnav from '../../RecruitingSubnav'
// Imported here, not inside the test, so loading the page is not part of the test's time limit.
import { deskBlastWarning } from '../../RecruitingBlast'
import { deskOps, emptyDeskStore, DESK_STORAGE_KEY } from '../../../recruiting/desk/storage'
import { emptyOfferInput } from '../../../recruiting/desk/offers'
import type { DeskStore } from '../../../recruiting/desk/types'
import type { RecruitingV2Contact } from '../../../recruiting/v2/types'

vi.mock('../../../lib/supabaseClient', () => ({ supabaseEnvConfigured: false, supabase: null }))

const NOW = '2026-12-30T00:00:00.000Z'

function storeWith(stage: 'high_school' | 'college' | null): DeskStore {
	let s = deskOps.setProfile(emptyDeskStore(), { stage, gradYear: 2028, sport: 'soccer', targetDivision: 'D1' })
	s = deskOps.addOffer(s, { ...emptyOfferInput('Soccer'), school: 'State U', costOfAttendance: 50000, scholarshipPercent: 50, contractYears: 4 }, NOW, 'o1')
	s = deskOps.addOffer(
		s,
		{ ...emptyOfferInput('Soccer'), school: 'Tech', costOfAttendance: 40000, scholarshipPercent: 100, revenueSharePerYear: 15000, revenueShareYears: 2, buyoutTerms: 'Repay year 1 if I transfer' },
		NOW,
		'o2'
	)
	s = deskOps.addVisit(s, { school: 'Tech', kind: 'official', date: '2027-01-16', whoGoing: 'Me and a parent', questions: '', learned: '' }, NOW, 'v1')
	return s
}

const shortlist: RecruitingV2Contact[] = [
	{ placeId: 'p1', starred: true, status: 'Shortlisted', notes: 'Great fit', lastContactedAt: null, createdAt: NOW, updatedAt: NOW, place: { name: 'Riverside College' } },
]

function render(store: DeskStore) {
	return renderToStaticMarkup(
		createElement(RecruitingDesk, { athlete: null, today: '2026-12-30', initialStore: store, initialShortlist: shortlist })
	)
}

describe('Recruiting Desk', () => {
	it('says the data stays on this device and shows the contact line', () => {
		const html = render(storeWith('high_school'))
		expect(html).toContain('data-testid="recruiting-desk"')
		expect(html).toContain('Saved on this device only for now')
		expect(html).toContain('NCAA Division I coaches can reply to you from June 15, 2026.')
		expect(html).toContain('Verify on the NCAA site or with your coach')
	})

	it('compares offers side by side with promised and estimated totals', () => {
		const html = render(storeWith('high_school'))
		expect(html).toContain('data-testid="desk-offer-compare"')
		expect(html).toContain('$100,000')
		expect(html).toContain('Total promised')
		expect(html).toContain('Read any revenue-share contract with a parent, guardian or adviser')
		expect(html).toContain('Buyout or repayment terms')
	})

	it('shows the transfer banner within 30 days of a window, but not to high school recruits', () => {
		expect(render(storeWith('college'))).toContain('data-testid="desk-transfer-banner"')
		expect(render(storeWith(null))).toContain('opens January 4, 2027 (in 5 days)')
		expect(render(storeWith('high_school'))).not.toContain('data-testid="desk-transfer-banner"')
	})

	it('builds the printable plan with name, shortlist, visits and offers', () => {
		const html = render(storeWith('high_school'))
		expect(html).toContain('data-testid="recruiting-plan-print"')
		expect(html).toContain('Riverside College')
		expect(html).toContain('January 16, 2027')
		expect(html).toContain('data-testid="plan-offer-table"')
		expect(html).toContain('Have a parent or guardian review everything')
	})

	it('renders an empty desk without saved data', () => {
		const html = render(emptyDeskStore())
		expect(html).toContain('Pick your sport and grad year')
		expect(html).toContain('No offers yet')
	})
})

describe('Recruiting subnav', () => {
	it('lists every recruiting tool and marks the current one', () => {
		const html = renderToStaticMarkup(createElement(RecruitingSubnav, { currentPath: '/app/recruiting/desk', onNavigate: () => {} }))
		for (const key of ['search', 'desk', 'board', 'blast']) expect(html).toContain(`data-testid="recruiting-subnav-${key}"`)
		expect(html).toMatch(/aria-current="page"[^>]*data-testid="recruiting-subnav-desk"|data-testid="recruiting-subnav-desk"[^>]*aria-current="page"/)
	})
})

describe('Recruiting Blast contact-date warning', () => {
	afterEach(() => {
		vi.unstubAllGlobals()
	})

	it('warns from the desk profile before coaches may reply, and never blocks', async () => {
		const data: Record<string, string> = {
			[DESK_STORAGE_KEY]: JSON.stringify(deskOps.setProfile(emptyDeskStore(), { stage: 'high_school', gradYear: 2030, sport: 'soccer' })),
		}
		vi.stubGlobal('localStorage', {
			getItem: (k: string) => data[k] ?? null,
			setItem: (k: string, v: string) => {
				data[k] = v
			},
			removeItem: (k: string) => {
				delete data[k]
			},
		})
		expect(deskBlastWarning(null, '2026-12-30')).toMatch(/can't reply to you personally until June 15, 2028/)
		expect(deskBlastWarning(null, '2028-06-15')).toBeNull()
	})
})
