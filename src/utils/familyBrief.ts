import type { AthleteProfile } from '../types'
import { load, save } from './storage'
import { type FamilySettings, isMinorsModeOn } from './familySettings'
import { getStateNilView, resolveStateCode } from './stateNil'
import { HS_NIL_STATUS_LABEL, RULES_CHECKED_ON as STATE_RULES_CHECKED_ON } from '../data/stateHighSchoolNil'
import { AGENT_REGISTRATION_NOTE, FEDERAL_FEE_CAP_NOTE, RULES_CHECKED_ON as AGENT_RULES_CHECKED_ON } from '../data/agentCheck'
import { MINOR_STEPS } from '../data/minorsMode'
import { itemsForMode } from './agentCheck'
import { MONEY_LESSONS, QUARTERLY_TAX_DATES } from './moneyCourse'

/** "Our decisions" notes typed on the Family brief. Stored on this device only. */
export const FAMILY_BRIEF_NOTES_KEY = 'family.brief.notes'
export const FAMILY_BRIEF_NOTES_MAX = 2000

export type FamilyBrief = {
	athleteName: string
	sport: string
	schoolLevel: string
	stateName: string
	stateStatus: string
	stateSummary: string
	stateRulesCheckedOn: string
	minorsMode: boolean
	minorSteps: string[]
	agentQuestions: string[]
	agentNotes: string[]
	agentRulesCheckedOn: string
	moneyBasics: Array<{ title: string; points: string[] }>
	taxDates: string[]
}

const NOT_SET = 'Not set yet'

export function buildFamilyBrief(
	athlete: AthleteProfile | null | undefined,
	settings: FamilySettings
): FamilyBrief {
	const minorsMode = isMinorsModeOn(settings, athlete?.schoolLevel)
	const code = resolveStateCode(settings.stateCode, athlete?.location)
	const view = getStateNilView(code)
	const sport = (athlete?.sports || [])
		.map((s) => (s?.sportName || '').trim())
		.filter(Boolean)
		.join(', ')

	return {
		athleteName: (athlete?.name || '').trim() || NOT_SET,
		sport: sport || NOT_SET,
		schoolLevel: (athlete?.schoolLevel || '').trim() || NOT_SET,
		stateName: view.name || NOT_SET,
		stateStatus: view.entry ? HS_NIL_STATUS_LABEL[view.entry.status] : 'General rule (no state-specific entry yet)',
		stateSummary: view.summary,
		stateRulesCheckedOn: STATE_RULES_CHECKED_ON,
		minorsMode,
		minorSteps: MINOR_STEPS.map((s) => s.label),
		agentQuestions: itemsForMode(minorsMode).map((i) => i.ask),
		agentNotes: [AGENT_REGISTRATION_NOTE, FEDERAL_FEE_CAP_NOTE.text],
		agentRulesCheckedOn: AGENT_RULES_CHECKED_ON,
		moneyBasics: MONEY_LESSONS.map((l) => ({ title: l.title, points: [...l.keyPoints] })),
		taxDates: [...QUARTERLY_TAX_DATES],
	}
}

export function normalizeBriefNotes(raw: unknown): string {
	return typeof raw === 'string' ? raw.slice(0, FAMILY_BRIEF_NOTES_MAX) : ''
}

export function loadBriefNotes(): string {
	return normalizeBriefNotes(load<unknown>(FAMILY_BRIEF_NOTES_KEY, ''))
}

export function saveBriefNotes(notes: string): void {
	save(FAMILY_BRIEF_NOTES_KEY, normalizeBriefNotes(notes))
}
