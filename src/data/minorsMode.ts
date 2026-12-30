/**
 * Minors' mode copy and guardian steps. Static content only.
 * Shown when the athlete says they are under 18 (or has not answered and their profile
 * says middle or high school).
 */

export type ChecklistStep = { id: string; label: string }

export const GUARDIAN_BANNER_TEXT =
	'Under 18: a parent or guardian should read every NIL offer, message and contract with you, and sign anything you sign.'

export const MINORS_PRIVACY_NOTE =
	'Your under-18 answer and state choice are saved on this device only. NIL Roster never asks for a birth date. While minors’ mode is on, your location and outside links are hidden on your profile preview and its PDF, and guardian steps are added to your checklists.'

/** Steps a family can follow before any deal when the athlete is under 18. */
export const MINOR_STEPS: readonly ChecklistStep[] = [
	{ id: 'minor_guardian_reads', label: 'A parent or guardian reads every offer and contract before anything is signed.' },
	{ id: 'minor_guardian_signs', label: 'A parent or guardian signs with the athlete; most contracts with minors need it to hold up.' },
	{ id: 'minor_school_check', label: 'Check with the athletic director or state association before you agree, and file any required disclosure on time.' },
	{ id: 'minor_messages', label: 'Keep a parent or guardian on messages with brands, agents and collectives. No private meetups.' },
	{ id: 'minor_money', label: 'Decide together where payments go, such as an account a parent or guardian can see.' },
	{ id: 'minor_court_check', label: 'For larger or long contracts, ask a lawyer whether your state wants a court to approve a minor’s contract.' },
]

export const GUARDIAN_REVIEW_STEP: ChecklistStep = {
	id: 'guardian_review',
	label: 'Have a parent or guardian review this with you.',
}

/** Adds the guardian review step to the end of a checklist when minors' mode is on. */
export function withGuardianSteps<T extends ChecklistStep>(
	steps: readonly T[],
	minorsMode: boolean
): Array<T | ChecklistStep> {
	if (!minorsMode) return [...steps]
	if (steps.some((s) => s.id === GUARDIAN_REVIEW_STEP.id)) return [...steps]
	return [...steps, GUARDIAN_REVIEW_STEP]
}
