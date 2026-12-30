import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import AgentCheck from '../family/AgentCheck'
import StateRulesLookup from '../family/StateRulesLookup'
import FamilyBrief from '../family/FamilyBrief'
import GuardianBanner from '../family/GuardianBanner'
import FamilyToolsCard from '../family/FamilyToolsCard'
import LearnSubnav from '../family/LearnSubnav'
import PublicProfile from '../PublicProfile'
import NILHub from '../../pages/NILHub'
import type { AthleteProfile } from '../../types'

function stubStorage(initial: Record<string, unknown> = {}) {
	const store = new Map<string, string>(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]))
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
		setItem: (key: string, value: string) => {
			store.set(key, value)
		},
		removeItem: (key: string) => {
			store.delete(key)
		},
		clear: () => store.clear(),
		key: () => null,
		length: 0,
	})
}

const hsAthlete: AthleteProfile = {
	id: 'a1',
	name: 'Jordan Test',
	school: 'Central High',
	schoolLevel: 'High School',
	level: 'high school',
	sports: [{ sportName: 'Football', positions: ['WR'] }],
	location: 'Austin, TX',
	socialHandles: [{ platform: 'Instagram', handle: '@jordan', url: 'https://instagram.example/jordan' }],
	contentStyles: [],
	personality: '',
	values: [],
	timePerWeekHours: 3,
	professionalism: 'Developing',
	createdAt: 0,
}

const html = (el: ReturnType<typeof createElement>) => renderToStaticMarkup(el)

beforeEach(() => {
	stubStorage()
})

describe('agent check component', () => {
	it('renders questions, pending fee cap, score and the rules-checked date', () => {
		const out = html(createElement(AgentCheck, { schoolLevel: 'College' }))
		expect(out).toContain('data-testid="agent-check"')
		expect(out).toContain('data-testid="agent-item-registered"')
		expect(out).toContain('data-testid="agent-fee-cap-status"')
		expect(out).toContain('pending')
		expect(out).toContain('0 of 11 red flags')
		expect(out).toContain('2026-12-30')
		expect(out).not.toContain('agent-item-guardian_signs')
	})

	it('adds the guardian question and counts saved flags for a minor', () => {
		stubStorage({ 'family.settings': { underEighteen: true, stateCode: null }, 'learn.agentCheck': { upfront_fee: 'yes' } })
		const out = html(createElement(AgentCheck, { schoolLevel: 'High School' }))
		expect(out).toContain('agent-item-guardian_signs')
		expect(out).toContain('1 of 12 red flags')
		expect(out).toContain('data-testid="agent-flag-upfront_fee"')
	})
})

describe('state rules component', () => {
	it('reads the state from the profile location and shows the checklist', () => {
		const out = html(createElement(StateRulesLookup, { schoolLevel: 'College', location: 'Austin, TX' }))
		expect(out).toContain('data-testid="state-rules-from-profile"')
		expect(out).toContain('Texas')
		expect(out).toContain('Check with your state association')
		expect(out).toContain('data-testid="hs-check-hs_no_marks"')
		expect(out).not.toContain('hs-check-guardian_review')
	})

	it('shows the general rule for a state without an entry and adds the guardian step for minors', () => {
		stubStorage({ 'family.settings': { underEighteen: true, stateCode: 'VT' } })
		const out = html(createElement(StateRulesLookup, { schoolLevel: 'High School', location: null }))
		expect(out).toContain('data-testid="state-rules-no-entry"')
		expect(out).toContain('Most states now let high school athletes')
		expect(out).toContain('hs-check-guardian_review')
	})
})

describe('family brief component', () => {
	it('prints the athlete, state, agent questions, minor steps and money basics', () => {
		const out = html(createElement(FamilyBrief, { athlete: hsAthlete }))
		expect(out).toContain('data-testid="family-brief"')
		expect(out).toContain('Jordan Test')
		expect(out).toContain('Texas')
		expect(out).toContain('data-testid="family-brief-minors"')
		expect(out).toContain('data-testid="family-brief-agent"')
		expect(out).toContain('data-testid="family-brief-money"')
		expect(out).toContain('data-testid="family-brief-decisions"')
		expect(out).not.toContain('Austin')
		expect(out).not.toContain('instagram.example')
	})
})

describe('minors mode on other surfaces', () => {
	it('shows the guardian banner only in minors mode', () => {
		expect(html(createElement(GuardianBanner, { schoolLevel: 'College' }))).toBe('')
		expect(html(createElement(GuardianBanner, { schoolLevel: 'High School' }))).toContain('data-testid="guardian-banner"')
		stubStorage({ 'family.settings': { underEighteen: false, stateCode: null } })
		expect(html(createElement(GuardianBanner, { schoolLevel: 'High School' }))).toBe('')
	})

	it('hides city and social links on the public profile in minors mode', () => {
		const minor = html(createElement(PublicProfile, { athlete: hsAthlete }))
		expect(minor).toContain('data-testid="public-profile-minors-note"')
		expect(minor).not.toContain('Austin, TX')
		expect(minor).not.toContain('instagram.example')
		expect(minor).toContain('@jordan')

		stubStorage({ 'family.settings': { underEighteen: false, stateCode: null } })
		const adult = html(createElement(PublicProfile, { athlete: hsAthlete }))
		expect(adult).toContain('Austin, TX')
		expect(adult).toContain('instagram.example')
		expect(adult).not.toContain('public-profile-minors-note')
	})

	it('keeps the NIL Hub finance checklist test ids and adds the course and guardian step', () => {
		const out = html(createElement(NILHub, { athlete: hsAthlete, onNavigate: () => {} }))
		expect(out).toContain('data-testid="nil-money-readiness"')
		expect(out).toContain('data-testid="finance-check-export_log"')
		expect(out).toContain('data-testid="finance-guardian-step"')
		expect(out).toContain('data-testid="money-course"')
		expect(out).toContain('NIL 401')
		expect(out).toContain('data-testid="nil-protect-agent-check"')
		// still renders with no props
		expect(html(createElement(NILHub))).toContain('data-testid="nil-money-readiness"')
	})

	it('offers the family tools from Settings and Network without contact details', () => {
		const settings = html(createElement(FamilyToolsCard, { onNavigate: () => {}, showSwitch: true, testId: 'settings-family-tools' }))
		expect(settings).toContain('data-testid="minors-mode-switch"')
		expect(settings).toContain('Are you under 18?')
		expect(settings).not.toContain('type="date"')
		expect(settings).toContain('never asks for a birth date')
		const network = html(createElement(FamilyToolsCard, { onNavigate: () => {}, testId: 'network-family-tools' }))
		expect(network).not.toContain('minors-mode-switch')
		expect(network).toContain('network-family-tools-family-brief')
		expect(network).not.toContain('@')
	})

	it('lists every Learn page in the subnav', () => {
		const out = html(createElement(LearnSubnav, { currentPath: '/app/learn/agent-check', onNavigate: () => {} }))
		for (const slug of ['nil-hub', 'agent-check', 'state-rules', 'family-brief', 'guidelines', 'resources', 'vendors']) {
			expect(out).toContain(`learn-subnav-${slug}`)
		}
		expect(out).toContain('aria-current="page"')
	})
})
