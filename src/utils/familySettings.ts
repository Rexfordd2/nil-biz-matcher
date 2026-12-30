import { load, save } from './storage'
import type { SchoolLevel } from '../types'

/**
 * Family settings kept on this device only (no database table, no account field).
 * Stores two answers: the "Are you under 18?" yes/no and the athlete's chosen state.
 * No birth date is ever asked for or stored.
 */
export const FAMILY_SETTINGS_KEY = 'family.settings'
export const FAMILY_SETTINGS_EVENT = 'family-settings-changed'

export type FamilySettings = {
	/** true = under 18, false = 18 or older, null = not answered yet */
	underEighteen: boolean | null
	/** Two-letter US state code (or DC) chosen by the athlete; null = use profile location */
	stateCode: string | null
}

export const FAMILY_SETTINGS_DEFAULTS: FamilySettings = {
	underEighteen: null,
	stateCode: null,
}

export function normalizeFamilySettings(raw: unknown): FamilySettings {
	const src =
		raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
	const under = src.underEighteen
	const code = typeof src.stateCode === 'string' ? src.stateCode.trim().toUpperCase() : ''
	return {
		underEighteen: under === true ? true : under === false ? false : null,
		stateCode: /^[A-Z]{2}$/.test(code) ? code : null,
	}
}

export function loadFamilySettings(): FamilySettings {
	return normalizeFamilySettings(load<unknown>(FAMILY_SETTINGS_KEY, FAMILY_SETTINGS_DEFAULTS))
}

export function saveFamilySettings(next: FamilySettings): void {
	save(FAMILY_SETTINGS_KEY, normalizeFamilySettings(next))
	try {
		if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
			window.dispatchEvent(new Event(FAMILY_SETTINGS_EVENT))
		}
	} catch {
		// ignore (non-browser test environments)
	}
}

const YOUTH_LEVELS: ReadonlyArray<SchoolLevel> = ['Middle School', 'High School']

/**
 * Minors' mode is on when the athlete answered "yes, under 18". When they have not answered
 * and their profile says middle or high school, it is on by default (the stricter choice).
 */
export function isMinorsModeOn(
	settings: FamilySettings,
	schoolLevel?: SchoolLevel | string | null
): boolean {
	if (settings.underEighteen === true) return true
	if (settings.underEighteen === false) return false
	return YOUTH_LEVELS.includes(schoolLevel as SchoolLevel)
}

/** True when minors' mode is only on because of the school-level default. */
export function isMinorsModeAssumed(
	settings: FamilySettings,
	schoolLevel?: SchoolLevel | string | null
): boolean {
	return settings.underEighteen === null && isMinorsModeOn(settings, schoolLevel)
}
