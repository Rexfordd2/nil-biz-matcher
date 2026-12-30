import { load, save } from './storage'
import {
	DEFAULT_HS_NIL_SUMMARY,
	HS_BEFORE_YOU_SIGN,
	STATE_HS_NIL_ENTRIES,
	type StateHsNilEntry,
	US_STATES,
} from '../data/stateHighSchoolNil'
import { withGuardianSteps, type ChecklistStep } from '../data/minorsMode'

export type StateNilView = {
	code: string | null
	name: string | null
	/** Specific entry when we have one; null means the general default applies */
	entry: StateHsNilEntry | null
	summary: string
}

const byCode = new Map(STATE_HS_NIL_ENTRIES.map((e) => [e.code, e]))
const nameToCode = new Map(US_STATES.map((s) => [s.name.toLowerCase(), s.code]))
const codes = new Set(US_STATES.map((s) => s.code))

export function stateName(code: string | null | undefined): string | null {
	if (!code) return null
	return US_STATES.find((s) => s.code === code.toUpperCase())?.name ?? null
}

/**
 * Reads a US state from a free-text profile location such as "Austin, TX" or
 * "Columbus, Ohio". Returns null when no state is clear.
 */
export function parseStateFromLocation(location: string | null | undefined): string | null {
	const text = (location || '').trim()
	if (!text) return null
	const parts = text.split(',').map((p) => p.trim()).filter(Boolean)
	for (const part of parts.reverse()) {
		const cleaned = part.replace(/\b\d{5}(-\d{4})?\b/g, '').replace(/\b(USA|US|United States)\b/gi, '').trim()
		if (!cleaned) continue
		const upper = cleaned.toUpperCase()
		if (/^[A-Z]{2}$/.test(upper) && codes.has(upper)) return upper
		const named = nameToCode.get(cleaned.toLowerCase())
		if (named) return named
	}
	return null
}

export function getStateNilView(code: string | null | undefined): StateNilView {
	const c = code ? code.toUpperCase() : null
	const valid = c && codes.has(c) ? c : null
	const entry = valid ? byCode.get(valid) ?? null : null
	return {
		code: valid,
		name: stateName(valid),
		entry,
		summary: entry ? entry.summary : DEFAULT_HS_NIL_SUMMARY,
	}
}

/** Picks the athlete's chosen state first, then the one read from their profile location. */
export function resolveStateCode(chosen: string | null | undefined, location?: string | null): string | null {
	const c = chosen ? chosen.toUpperCase() : null
	if (c && codes.has(c)) return c
	return parseStateFromLocation(location)
}

export function hsBeforeYouSign(minorsMode: boolean): ChecklistStep[] {
	return withGuardianSteps(HS_BEFORE_YOU_SIGN, minorsMode)
}

/** Done marks for the high school before-you-sign checklist. Booleans only, this device only. */
export const HS_CHECKLIST_KEY = 'learn.hsChecklist'

export type HsChecklistState = Record<string, boolean>

export function normalizeHsChecklist(raw: unknown): HsChecklistState {
	const src =
		raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
	const out: HsChecklistState = {}
	for (const step of hsBeforeYouSign(true)) out[step.id] = src[step.id] === true
	return out
}

export function loadHsChecklist(): HsChecklistState {
	return normalizeHsChecklist(load<unknown>(HS_CHECKLIST_KEY, {}))
}

export function saveHsChecklist(state: HsChecklistState): void {
	save(HS_CHECKLIST_KEY, normalizeHsChecklist(state))
}
