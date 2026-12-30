/**
 * Visit planner and commitment checklist helpers.
 */

import { compareIso, isIsoDate, type IsoDate } from './dates'
import type { Visit } from './types'

export const OFFICIAL_VISIT_RULE =
	'Division I: one official (school-paid) visit per school. Unofficial visits, which you pay for, are not limited the same way.'

export const DEFAULT_VISIT_QUESTIONS = [
	'Where do I fit on the depth chart or roster, and is my spot guaranteed?',
	'What does my aid or revenue-share agreement cover each year, and can it be reduced?',
	'Who pays for medical care if I am hurt, during and after my time here?',
	'What academic support do athletes get (tutors, advisers, class scheduling)?',
	'Can I talk with current players without coaches in the room?',
].join('\n')

/** Visits in date order; undated visits last, newest first among them. */
export function sortVisits(visits: readonly Visit[]): Visit[] {
	return [...visits].sort((a, b) => {
		const ad = isIsoDate(a.date)
		const bd = isIsoDate(b.date)
		if (ad && bd) return compareIso(a.date, b.date)
		if (ad) return -1
		if (bd) return 1
		return b.createdAt.localeCompare(a.createdAt)
	})
}

function schoolKey(name: string): string {
	return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Schools with more than one official visit logged (Division I allows one per school). */
export function duplicateOfficialVisits(visits: readonly Visit[]): string[] {
	const counts = new Map<string, { name: string; n: number }>()
	for (const v of visits) {
		if (v.kind !== 'official' || !v.school.trim()) continue
		const k = schoolKey(v.school)
		const cur = counts.get(k)
		counts.set(k, { name: cur?.name ?? v.school.trim(), n: (cur?.n ?? 0) + 1 })
	}
	return [...counts.values()].filter(c => c.n > 1).map(c => c.name)
}

export function upcomingVisits(visits: readonly Visit[], today: IsoDate): Visit[] {
	return sortVisits(visits).filter(v => isIsoDate(v.date) && compareIso(v.date, today) >= 0)
}

export type ChecklistItem = { id: string; label: string; detail?: string; minorsOnly?: boolean }

export const COMMITMENT_CHECKLIST: readonly ChecklistItem[] = [
	{
		id: 'read_aid_agreement',
		label: 'Read the full scholarship or aid agreement',
		detail: 'It replaced the National Letter of Intent. Know what it covers each year and what can end it.',
	},
	{
		id: 'roster_spot',
		label: 'Ask whether your roster spot is guaranteed',
		detail: 'Roster limits replaced scholarship limits in many sports. Ask what happens to your aid if you are cut.',
	},
	{
		id: 'medical',
		label: 'Ask about medical coverage',
		detail: 'Who pays for injuries during your career and after it ends.',
	},
	{ id: 'academics', label: 'Ask about academic support', detail: 'Tutors, advisers, your major, and class times around practice.' },
	{ id: 'current_players', label: 'Talk with current players', detail: 'Ideally without coaches present.' },
	{
		id: 'revenue_share',
		label: 'Read any revenue-share or NIL contract line by line',
		detail: 'Watch for buyout or repayment clauses and who controls your NIL.',
	},
	{
		id: 'transfer',
		label: 'Understand what transferring later would mean',
		detail: 'Windows, the eligibility clock, and any money you would owe back.',
	},
	{
		id: 'parent_review',
		label: 'Have a parent or guardian review everything',
		detail: 'Required in practice if you are under 18: they usually sign too.',
		minorsOnly: true,
	},
]

export const SIGNING_NOTE = 'Signing an aid agreement ends recruiting by other schools in your sport. Be sure before you sign.'

export function checklistProgress(checked: Record<string, boolean>, items: readonly ChecklistItem[] = COMMITMENT_CHECKLIST) {
	const done = items.filter(i => checked[i.id]).length
	return { done, total: items.length }
}
