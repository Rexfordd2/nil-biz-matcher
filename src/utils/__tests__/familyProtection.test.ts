import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
	FAMILY_SETTINGS_KEY,
	isMinorsModeAssumed,
	isMinorsModeOn,
	loadFamilySettings,
	normalizeFamilySettings,
	saveFamilySettings,
} from '../familySettings'
import {
	isFlagged,
	itemsForMode,
	loadAgentAnswers,
	normalizeAgentAnswers,
	saveAgentAnswers,
	scoreAgentCheck,
} from '../agentCheck'
import { AGENT_CHECK_ITEMS, FEDERAL_FEE_CAP_NOTE, RULES_CHECKED_ON as AGENT_DATE } from '../../data/agentCheck'
import {
	getStateNilView,
	hsBeforeYouSign,
	loadHsChecklist,
	normalizeHsChecklist,
	parseStateFromLocation,
	resolveStateCode,
	saveHsChecklist,
} from '../stateNil'
import {
	DEFAULT_HS_NIL_SUMMARY,
	HS_NIL_STATUS_LABEL,
	RULES_CHECKED_ON as STATE_DATE,
	STATE_HS_NIL_ENTRIES,
	US_STATES,
} from '../../data/stateHighSchoolNil'
import { GUARDIAN_REVIEW_STEP, MINOR_STEPS, withGuardianSteps } from '../../data/minorsMode'
import {
	loadMoneyCourse,
	MONEY_COURSE_KEY,
	MONEY_LESSONS,
	moneyCourseProgress,
	normalizeMoneyCourse,
	QUARTERLY_TAX_DATES,
	saveMoneyCourse,
} from '../moneyCourse'
import {
	buildFamilyBrief,
	FAMILY_BRIEF_NOTES_MAX,
	loadBriefNotes,
	saveBriefNotes,
} from '../familyBrief'
import type { AthleteProfile } from '../../types'

function stubStorage() {
	const store = new Map<string, string>()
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
	return store
}

function athlete(partial: Partial<AthleteProfile> = {}): AthleteProfile {
	return {
		id: 'a1',
		name: 'Jordan Test',
		school: 'Central High',
		schoolLevel: 'High School',
		sports: [{ sportName: 'Football', positions: ['WR'] }],
		location: 'Austin, TX',
		socialHandles: [],
		contentStyles: [],
		personality: '',
		values: [],
		timePerWeekHours: 3,
		professionalism: 'Developing',
		createdAt: 0,
		...partial,
	}
}

beforeEach(() => {
	stubStorage()
})

describe('family settings (device only)', () => {
	it('defaults to unanswered and no state', () => {
		expect(loadFamilySettings()).toEqual({ underEighteen: null, stateCode: null })
	})

	it('normalizes bad input and keeps only a yes/no and a two-letter state', () => {
		expect(normalizeFamilySettings({ underEighteen: 'yes', stateCode: 'texas', birthDate: '2010-01-01' })).toEqual({
			underEighteen: null,
			stateCode: null,
		})
		expect(normalizeFamilySettings({ underEighteen: false, stateCode: ' oh ' })).toEqual({
			underEighteen: false,
			stateCode: 'OH',
		})
	})

	it('persists under family.settings without any birth date field', () => {
		saveFamilySettings({ underEighteen: true, stateCode: 'CA' })
		const raw = localStorage.getItem(FAMILY_SETTINGS_KEY) || ''
		expect(JSON.parse(raw)).toEqual({ underEighteen: true, stateCode: 'CA' })
		expect(raw).not.toMatch(/birth|dob|age/i)
	})

	it('switches minors mode on by answer, or by high school level when unanswered', () => {
		expect(isMinorsModeOn({ underEighteen: true, stateCode: null }, 'College')).toBe(true)
		expect(isMinorsModeOn({ underEighteen: false, stateCode: null }, 'High School')).toBe(false)
		expect(isMinorsModeOn({ underEighteen: null, stateCode: null }, 'High School')).toBe(true)
		expect(isMinorsModeOn({ underEighteen: null, stateCode: null }, 'Middle School')).toBe(true)
		expect(isMinorsModeOn({ underEighteen: null, stateCode: null }, 'College')).toBe(false)
		expect(isMinorsModeAssumed({ underEighteen: null, stateCode: null }, 'High School')).toBe(true)
		expect(isMinorsModeAssumed({ underEighteen: true, stateCode: null }, 'High School')).toBe(false)
	})

	it('adds the guardian review step only in minors mode, once', () => {
		const steps = [{ id: 'a', label: 'A' }]
		expect(withGuardianSteps(steps, false)).toEqual(steps)
		expect(withGuardianSteps(steps, true)).toEqual([...steps, GUARDIAN_REVIEW_STEP])
		expect(withGuardianSteps([...steps, GUARDIAN_REVIEW_STEP], true)).toHaveLength(2)
		expect(MINOR_STEPS.length).toBeGreaterThanOrEqual(4)
	})
})

describe('agent check', () => {
	it('carries the rules-checked date and a pending federal fee cap', () => {
		expect(AGENT_DATE).toBe('2026-12-30')
		expect(FEDERAL_FEE_CAP_NOTE.status).toBe('pending')
		expect(FEDERAL_FEE_CAP_NOTE.text).toMatch(/5%/)
		expect(FEDERAL_FEE_CAP_NOTE.text).toMatch(/not confirmed/i)
	})

	it('covers every red flag in the brief', () => {
		const ids = AGENT_CHECK_ITEMS.map((i) => i.id)
		for (const id of [
			'registered',
			'fee_over_5',
			'past_eligibility',
			'fee_on_scholarship',
			'third_party_paid',
			'all_categories',
			'auto_renew',
			'termination_clause',
			'upfront_fee',
			'pressure',
			'guarantees',
			'guardian_signs',
		]) {
			expect(ids).toContain(id)
		}
		expect(new Set(ids).size).toBe(ids.length)
	})

	it('shows the guardian question only in minors mode', () => {
		expect(itemsForMode(false).some((i) => i.id === 'guardian_signs')).toBe(false)
		expect(itemsForMode(true).some((i) => i.id === 'guardian_signs')).toBe(true)
	})

	it('flags by the right answer per question', () => {
		const registered = AGENT_CHECK_ITEMS.find((i) => i.id === 'registered')!
		const upfront = AGENT_CHECK_ITEMS.find((i) => i.id === 'upfront_fee')!
		expect(isFlagged(registered, 'no')).toBe(true)
		expect(isFlagged(registered, 'yes')).toBe(false)
		expect(isFlagged(upfront, 'yes')).toBe(true)
		expect(isFlagged(upfront, 'unsure')).toBe(false)
	})

	it('scores clear, caution and stop', () => {
		expect(scoreAgentCheck({}, false).answered).toBe(0)
		expect(scoreAgentCheck({ registered: 'yes', upfront_fee: 'no' }, false).level).toBe('clear')
		expect(scoreAgentCheck({ pressure: 'unsure' }, false).level).toBe('caution')
		expect(scoreAgentCheck({ pressure: 'yes' }, false).level).toBe('caution')
		const stop = scoreAgentCheck({ pressure: 'yes', upfront_fee: 'yes', guarantees: 'yes' }, false)
		expect(stop.level).toBe('stop')
		expect(stop.flags).toHaveLength(3)
		expect(scoreAgentCheck({ guardian_signs: 'no' }, true).level).toBe('stop')
	})

	it('puts flagged and unsure questions first in the questions to ask', () => {
		const r = scoreAgentCheck({ guarantees: 'yes', auto_renew: 'unsure' }, false)
		const guarantees = AGENT_CHECK_ITEMS.find((i) => i.id === 'guarantees')!.ask
		const autoRenew = AGENT_CHECK_ITEMS.find((i) => i.id === 'auto_renew')!.ask
		expect(r.questionsToAsk.slice(0, 2)).toEqual([guarantees, autoRenew])
		expect(r.questionsToAsk).toHaveLength(itemsForMode(false).length)
	})

	it('stores answers only, under learn.agentCheck, dropping unknown keys', () => {
		saveAgentAnswers({ registered: 'no', bogus: 'yes' } as never)
		expect(JSON.parse(localStorage.getItem('learn.agentCheck')!)).toEqual({ registered: 'no' })
		expect(loadAgentAnswers()).toEqual({ registered: 'no' })
		expect(normalizeAgentAnswers({ pressure: 'maybe' })).toEqual({})
	})
})

describe('state high school NIL data', () => {
	it('carries the rules-checked date', () => {
		expect(STATE_DATE).toBe('2026-12-30')
	})

	it('has valid, unique state codes and a label for every status', () => {
		const codes = new Set(US_STATES.map((s) => s.code))
		expect(codes.size).toBe(51)
		const seen = new Set<string>()
		for (const e of STATE_HS_NIL_ENTRIES) {
			expect(codes.has(e.code), e.code).toBe(true)
			expect(seen.has(e.code), e.code).toBe(false)
			seen.add(e.code)
			expect(HS_NIL_STATUS_LABEL[e.status]).toBeTruthy()
			expect(e.summary.length).toBeGreaterThan(20)
			expect(US_STATES.find((s) => s.code === e.code)!.name).toBe(e.name)
		}
	})

	it('falls back to the general default for states without an entry', () => {
		const view = getStateNilView('VT')
		expect(view.name).toBe('Vermont')
		expect(view.entry).toBeNull()
		expect(view.summary).toBe(DEFAULT_HS_NIL_SUMMARY)
		expect(getStateNilView(null).summary).toBe(DEFAULT_HS_NIL_SUMMARY)
		expect(getStateNilView('ZZ').code).toBeNull()
		expect(getStateNilView('ca').entry?.association).toBe('CIF')
	})

	it('reads a state from free-text profile locations', () => {
		expect(parseStateFromLocation('Austin, TX')).toBe('TX')
		expect(parseStateFromLocation('Columbus, Ohio')).toBe('OH')
		expect(parseStateFromLocation('Newark, NJ 07102')).toBe('NJ')
		expect(parseStateFromLocation('Miami, FL, USA')).toBe('FL')
		expect(parseStateFromLocation('Somewhere')).toBeNull()
		expect(parseStateFromLocation('')).toBeNull()
		expect(resolveStateCode('ga', 'Austin, TX')).toBe('GA')
		expect(resolveStateCode(null, 'Austin, TX')).toBe('TX')
	})

	it('adds the guardian step to the before-you-sign checklist in minors mode', () => {
		expect(hsBeforeYouSign(false).some((s) => s.id === GUARDIAN_REVIEW_STEP.id)).toBe(false)
		expect(hsBeforeYouSign(true).some((s) => s.id === GUARDIAN_REVIEW_STEP.id)).toBe(true)
	})

	it('stores checklist booleans only', () => {
		saveHsChecklist({ hs_no_marks: true, extra: true })
		const stored = JSON.parse(localStorage.getItem('learn.hsChecklist')!)
		expect(stored.hs_no_marks).toBe(true)
		expect(stored.extra).toBeUndefined()
		expect(loadHsChecklist().hs_no_marks).toBe(true)
		expect(normalizeHsChecklist(null).hs_no_marks).toBe(false)
	})
})

describe('NIL 401 money basics', () => {
	it('has the five lessons and the four estimated tax dates', () => {
		expect(MONEY_LESSONS.map((l) => l.id)).toEqual([
			'budget_first',
			'taxes_quarterly',
			'separate_account',
			'read_contract',
			'after_sport',
		])
		expect(QUARTERLY_TAX_DATES).toEqual(['April 15', 'June 15', 'September 15', 'January 15 (next year)'])
	})

	it('tracks done lessons in learn.money401', () => {
		expect(moneyCourseProgress(loadMoneyCourse())).toEqual({ done: 0, total: 5 })
		saveMoneyCourse({ budget_first: true, read_contract: true, junk: true })
		const stored = JSON.parse(localStorage.getItem(MONEY_COURSE_KEY)!)
		expect(stored.junk).toBeUndefined()
		expect(moneyCourseProgress(loadMoneyCourse())).toEqual({ done: 2, total: 5 })
		expect(normalizeMoneyCourse({ budget_first: 'yes' }).budget_first).toBe(false)
	})

	it('never mentions health topics', () => {
		const text = JSON.stringify(MONEY_LESSONS)
		expect(text).not.toMatch(/health|medical|injur/i)
	})
})

describe('family brief', () => {
	it('builds from the profile and family settings', () => {
		const brief = buildFamilyBrief(athlete(), { underEighteen: null, stateCode: null })
		expect(brief.athleteName).toBe('Jordan Test')
		expect(brief.sport).toBe('Football')
		expect(brief.schoolLevel).toBe('High School')
		expect(brief.stateName).toBe('Texas')
		expect(brief.minorsMode).toBe(true)
		expect(brief.agentQuestions).toHaveLength(itemsForMode(true).length)
		expect(brief.moneyBasics).toHaveLength(5)
		expect(brief.taxDates).toHaveLength(4)
		expect(brief.stateRulesCheckedOn).toBe('2026-12-30')
	})

	it('uses the chosen state and the adult question set when not a minor', () => {
		const brief = buildFamilyBrief(athlete({ schoolLevel: 'College' }), { underEighteen: false, stateCode: 'NY' })
		expect(brief.stateName).toBe('New York')
		expect(brief.minorsMode).toBe(false)
		expect(brief.agentQuestions).toHaveLength(itemsForMode(false).length)
	})

	it('does not carry city, contacts or private profile fields', () => {
		const brief = buildFamilyBrief(
			athlete({
				location: 'Austin, TX',
				trustedCircle: [{ role: 'parent_guardian', name: 'Guardian Secret', email: 'g@example.com' }],
			}),
			{ underEighteen: true, stateCode: null }
		)
		const text = JSON.stringify(brief)
		expect(text).not.toContain('Austin')
		expect(text).not.toContain('Guardian Secret')
		expect(text).not.toContain('g@example.com')
	})

	it('handles a missing profile', () => {
		const brief = buildFamilyBrief(null, { underEighteen: null, stateCode: null })
		expect(brief.athleteName).toBe('Not set yet')
		expect(brief.minorsMode).toBe(false)
	})

	it('keeps decision notes on this device with a size cap', () => {
		saveBriefNotes('x'.repeat(FAMILY_BRIEF_NOTES_MAX + 50))
		expect(loadBriefNotes()).toHaveLength(FAMILY_BRIEF_NOTES_MAX)
	})
})
