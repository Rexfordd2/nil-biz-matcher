import type { DealReviewStatus, DealSelfCheck, SelfCheckAnswer } from '../../types'

export type SelfCheckKey = keyof DealSelfCheck

export type SelfCheckQuestion = {
	key: SelfCheckKey
	question: string
	/** The answer that reads as fine. */
	goodAnswer: SelfCheckAnswer
	allowNa?: boolean
	/** Shown when the answer is not the good one. */
	warning: string
}

export const SELF_CHECK_QUESTIONS: SelfCheckQuestion[] = [
	{
		key: 'businessPurpose',
		question: 'Does the deal have a clear business purpose and real deliverables?',
		goodAnswer: 'yes',
		warning: 'Spell out what you will do (posts, appearances, signings). Deals with no real work get a closer look.',
	},
	{
		key: 'marketRatePay',
		question: 'Is the pay in line with what the market pays for that work?',
		goodAnswer: 'yes',
		warning: 'Pay well above the market for the work is a common reason a deal is not cleared. Keep notes on how the price was set.',
	},
	{
		key: 'associatedParty',
		question:
			'Is the payer an associated party: a collective, a booster or donor who gave a lot to the school, or a company one of them controls?',
		goodAnswer: 'no',
		warning:
			'The College Sports Commission reviews deals with associated parties more closely. Make sure the purpose and the pay are easy to explain.',
	},
	{
		key: 'tiedToEnrollment',
		question: 'Is any pay tied to enrolling at, or staying at, a school?',
		goodAnswer: 'no',
		warning: 'Pay for enrolling or staying at a school is not allowed as NIL pay. Talk to your compliance office before signing.',
	},
	{
		key: 'schoolMarksPermission',
		question: 'If school marks or logos are used, do you have the school\u2019s permission?',
		goodAnswer: 'yes',
		allowNa: true,
		warning: 'Use school marks, logos or uniforms only with written permission from the school.',
	},
]

export const SELF_CHECK_ANSWER_LABELS: Record<SelfCheckAnswer, string> = {
	yes: 'Yes',
	no: 'No',
	unsure: 'Not sure',
	na: 'No marks used',
}

export type SelfCheckSummary = { answered: number; total: number; warnings: SelfCheckQuestion[]; associatedParty: boolean }

function isAnswer(v: unknown): v is SelfCheckAnswer {
	return v === 'yes' || v === 'no' || v === 'unsure' || v === 'na'
}

export function readSelfCheck(value: unknown): DealSelfCheck {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
	const v = value as Record<string, unknown>
	const out: DealSelfCheck = {}
	for (const q of SELF_CHECK_QUESTIONS) {
		const a = v[q.key]
		if (isAnswer(a)) out[q.key] = a
	}
	return out
}

export function summarizeSelfCheck(value: unknown): SelfCheckSummary {
	const check = readSelfCheck(value)
	const warnings: SelfCheckQuestion[] = []
	let answered = 0
	for (const q of SELF_CHECK_QUESTIONS) {
		const a = check[q.key]
		if (!a) continue
		answered += 1
		const fine = a === q.goodAnswer || (q.allowNa && a === 'na')
		if (!fine) warnings.push(q)
	}
	return {
		answered,
		total: SELF_CHECK_QUESTIONS.length,
		warnings,
		associatedParty: check.associatedParty === 'yes' || check.associatedParty === 'unsure',
	}
}

export const REVIEW_STATUSES: DealReviewStatus[] = ['not_submitted', 'submitted', 'cleared', 'needs_changes', 'not_cleared']

export const REVIEW_STATUS_LABELS: Record<DealReviewStatus, string> = {
	not_submitted: 'Not submitted',
	submitted: 'Submitted',
	cleared: 'Cleared',
	needs_changes: 'Needs changes',
	not_cleared: 'Not cleared',
}

export function readReviewStatus(value: unknown): DealReviewStatus {
	return REVIEW_STATUSES.includes(value as DealReviewStatus) ? (value as DealReviewStatus) : 'not_submitted'
}
