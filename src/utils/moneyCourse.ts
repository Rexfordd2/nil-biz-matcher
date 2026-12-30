import { load, save } from './storage'

/**
 * NIL 401 Money basics: a short course track in NIL Hub.
 * Plain educational copy, not financial, tax or legal advice.
 * Progress (done checkboxes) is stored on this device only.
 */
export const MONEY_COURSE_KEY = 'learn.money401'
export const MONEY_COURSE_CODE = 'NIL 401'
export const MONEY_COURSE_TITLE = 'Money basics'

export type MoneyLesson = {
	id: string
	number: string
	title: string
	minutes: number
	body: string[]
	keyPoints: string[]
}

export const QUARTERLY_TAX_DATES: readonly string[] = ['April 15', 'June 15', 'September 15', 'January 15 (next year)']

export const MONEY_LESSONS: readonly MoneyLesson[] = [
	{
		id: 'budget_first',
		number: '401.1',
		title: 'Budgeting your first NIL income',
		minutes: 4,
		body: [
			'Before you spend a dollar, split each payment on paper: a share for taxes, a share for savings, a share for gear and costs that help your sport or brand, and what is left to spend.',
			'Write down every payment and every cost in one place. A simple notebook or your Deals log works. It makes tax time and family conversations much easier.',
		],
		keyPoints: [
			'Set money aside for taxes from every payment.',
			'Track every payment and every cost in one place.',
			'Decide what to save before you decide what to spend.',
		],
	},
	{
		id: 'taxes_quarterly',
		number: '401.2',
		title: 'Taxes and quarterly estimates',
		minutes: 5,
		body: [
			'NIL money is usually treated as self-employment income. Nobody takes tax out for you, and you owe it even if a business never sends you a tax form. In the US, net self-employment earnings of $400 or more in a year usually mean a tax return is needed, even for a minor.',
			`If you expect to owe tax for the year, the IRS expects estimated payments four times a year: ${QUARTERLY_TAX_DATES.join(', ')}. When a date falls on a weekend or holiday it moves to the next business day. Your state may want estimates too.`,
			'A common rule of thumb is to set aside a share of each payment, often 25 to 30 percent, until a tax professional gives you a number that fits your situation.',
		],
		keyPoints: [
			'NIL income is usually self-employment income.',
			`Estimated tax dates: ${QUARTERLY_TAX_DATES.join(', ')}.`,
			'Ask a tax professional how much to set aside.',
		],
	},
	{
		id: 'separate_account',
		number: '401.3',
		title: 'Separating a business bank account',
		minutes: 3,
		body: [
			'Keep NIL money apart from birthday money and allowance. A separate account, even a simple one, shows clearly what you earned and what you spent on your NIL work.',
			'Athletes under 18 often need a parent or guardian on the account. Ask your bank what it allows for minors.',
		],
		keyPoints: [
			'Use one account just for NIL money.',
			'Under 18: a parent or guardian usually needs to be on the account.',
			'Pay NIL costs from that account so records stay clean.',
		],
	},
	{
		id: 'read_contract',
		number: '401.4',
		title: 'Reading a contract',
		minutes: 5,
		body: [
			'Look for six things in every deal: what you must do (deliverables), when you get paid and how, how long it lasts, whether you can work with other brands (exclusivity), how long the brand can use your name and image, and how either side can end it.',
			'If anything is vague, ask for it in writing. If the deal is large, long, or exclusive, have a lawyer read it before you sign.',
		],
		keyPoints: [
			'Deliverables, payment, length, exclusivity, image use, how to end it.',
			'Vague means ask. Big or long means a lawyer reads it.',
			'Never sign the same day under pressure.',
		],
	},
	{
		id: 'after_sport',
		number: '401.5',
		title: 'Saving for after sport',
		minutes: 4,
		body: [
			'Most athletic careers are short. Money saved now gives you choices later: school, a business, or a cushion while you find your next step.',
			'Start with an emergency fund. Ask a trusted adult or professional about longer-term savings; for example, earned income can make someone eligible for a retirement account, including a custodial one for a minor.',
		],
		keyPoints: [
			'Build an emergency fund first.',
			'Avoid raising your spending every time income goes up.',
			'Ask a professional about long-term savings options.',
		],
	},
]

export const MONEY_COURSE_DISCLAIMER =
	'Educational content only. This is not financial, tax, investment or legal advice. Talk with a qualified professional about your situation.'

export type MoneyCourseState = Record<string, boolean>

export function normalizeMoneyCourse(raw: unknown): MoneyCourseState {
	const src =
		raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
	const out: MoneyCourseState = {}
	for (const lesson of MONEY_LESSONS) out[lesson.id] = src[lesson.id] === true
	return out
}

export function loadMoneyCourse(): MoneyCourseState {
	return normalizeMoneyCourse(load<unknown>(MONEY_COURSE_KEY, {}))
}

export function saveMoneyCourse(state: MoneyCourseState): void {
	save(MONEY_COURSE_KEY, normalizeMoneyCourse(state))
}

export function moneyCourseProgress(state: MoneyCourseState): { done: number; total: number } {
	const normalized = normalizeMoneyCourse(state)
	return {
		done: MONEY_LESSONS.filter((l) => normalized[l.id]).length,
		total: MONEY_LESSONS.length,
	}
}
