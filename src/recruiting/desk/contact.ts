/**
 * Joins the athlete's desk profile with the rules table: the "coaches can reply from"
 * line on the desk and the soft warning in Recruiting Blast.
 */

import { DIVISIONS, RULE_SPORTS, lookupContactDate, type Division, type RuleSport } from '../rules/calendar'
import { compareIso, formatIsoDate, type IsoDate } from './dates'
import type { DeskProfile } from './types'

export function divisionLabel(d: Division): string {
	return DIVISIONS.find(x => x.id === d)?.label ?? d
}

export function ruleSportLabel(s: RuleSport): string {
	return RULE_SPORTS.find(x => x.id === s)?.label ?? s
}

export type ContactLine =
	| { kind: 'needs_info'; text: string }
	| { kind: 'few_limits'; text: string }
	| { kind: 'date'; date: IsoDate; reached: boolean; text: string }

/** "Coaches can reply to you from June 15, 2026" for the athlete's sport and target division. */
export function contactLine(profile: Pick<DeskProfile, 'gradYear' | 'sport' | 'targetDivision'>, today: IsoDate): ContactLine {
	const division = profile.targetDivision
	const sport = profile.sport ?? 'other'
	if (!profile.sport) {
		return { kind: 'needs_info', text: 'Pick your sport and grad year to see when coaches can reply to you.' }
	}
	const found = lookupContactDate(division, sport, profile.gradYear)
	if (!found) {
		return { kind: 'needs_info', text: 'Add your grad year to see when coaches can reply to you.' }
	}
	if (!found.date) {
		return {
			kind: 'few_limits',
			text: `${divisionLabel(division)} coaches can reply to you at any time (few contact limits).`,
		}
	}
	const reached = compareIso(today, found.date) >= 0
	return {
		kind: 'date',
		date: found.date,
		reached,
		text: `${divisionLabel(division)} coaches can reply to you from ${formatIsoDate(found.date)}.`,
	}
}

/**
 * Soft warning for Recruiting Blast. Never blocks sending: athletes may always email
 * coaches; coaches just can't reply personally before the date.
 */
export function blastContactWarning(profile: Pick<DeskProfile, 'gradYear' | 'sport' | 'targetDivision' | 'stage'>, today: IsoDate): string | null {
	if (profile.stage === 'college') return null
	const line = contactLine(profile, today)
	if (line.kind !== 'date' || line.reached) return null
	const sportPart = profile.sport && profile.sport !== 'other' ? ` in ${ruleSportLabel(profile.sport).toLowerCase()}` : ''
	return (
		`Heads up: ${divisionLabel(profile.targetDivision)} coaches${sportPart} ` +
		`can't reply to you personally until ${formatIsoDate(line.date)}. You can still send this. ` +
		'Until then they may only send general material like camp information or questionnaires. Verify the date with your coach.'
	)
}
