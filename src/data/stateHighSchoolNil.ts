/**
 * High school NIL rules by state: static, cautious summaries.
 *
 * Sources disagree on how many states allow high school NIL (roughly 36 to 45 plus DC
 * depending on who is counting and when). So this file holds a general default plus only
 * entries backed by well-known coverage, each marked "check with your state association".
 * Rules change often. To add a state: add one object to STATE_HS_NIL_ENTRIES and bump
 * RULES_CHECKED_ON after you review the whole file.
 *
 * Educational only. Not legal advice.
 */

export const RULES_CHECKED_ON = '2026-12-30'

export type HsNilStatus = 'allowed' | 'allowed_with_limits' | 'restricted' | 'changing'

export type StateHsNilEntry = {
	code: string
	name: string
	/** The state high school association, as commonly named */
	association: string
	status: HsNilStatus
	summary: string
}

export const HS_NIL_STATUS_LABEL: Record<HsNilStatus, string> = {
	allowed: 'Allowed with rules',
	allowed_with_limits: 'Allowed with tight limits',
	restricted: 'Restricted in recent coverage',
	changing: 'Changing: check before you act',
}

export const CHECK_WITH_ASSOCIATION =
	'Check with your state association and your athletic director. Rules change, and schools can add their own steps.'

/** Applies when a state has no specific entry here. */
export const DEFAULT_HS_NIL_SUMMARY =
	'Most states now let high school athletes earn from their name, image and likeness, with limits. Common rules: no school logos, uniforms or team marks; no deals tied to your school, your team’s results or recruiting to a school; a disclosure to your school or state association within a set number of days; and banned categories such as alcohol, tobacco and vaping, cannabis, gambling and adult content. A few states still restrict high school NIL.'

export const COMMON_HS_RULES: readonly string[] = [
	'No school logos, uniforms, mascots or team marks in NIL content unless the school approves.',
	'No deal can be tied to your school, your team’s results, playing time or recruiting to a school.',
	'Many states want the deal disclosed to your school or state association within a set number of days.',
	'Banned categories usually include alcohol, tobacco and vaping, cannabis, gambling and adult content; some states add more.',
]

/**
 * Specific entries. Keep summaries short and cautious; every entry still says to check.
 * Statuses reflect widely reported decisions through early 2026.
 */
export const STATE_HS_NIL_ENTRIES: readonly StateHsNilEntry[] = [
	{
		code: 'CA',
		name: 'California',
		association: 'CIF',
		status: 'allowed',
		summary: 'High school NIL has been allowed since 2021. School names, logos and uniforms stay off NIL content.',
	},
	{
		code: 'NY',
		name: 'New York',
		association: 'NYSPHSAA',
		status: 'allowed',
		summary: 'High school NIL has been allowed since 2021, with no school marks and no ties to recruiting.',
	},
	{
		code: 'NJ',
		name: 'New Jersey',
		association: 'NJSIAA',
		status: 'allowed',
		summary: 'Allowed since 2021, with a list of banned categories such as alcohol, tobacco, cannabis, gambling and adult content.',
	},
	{
		code: 'IL',
		name: 'Illinois',
		association: 'IHSA',
		status: 'allowed',
		summary: 'Allowed with rules, including no school marks and no deals tied to recruiting.',
	},
	{
		code: 'PA',
		name: 'Pennsylvania',
		association: 'PIAA',
		status: 'allowed',
		summary: 'Allowed with rules, including no school marks and limits on deal categories.',
	},
	{
		code: 'GA',
		name: 'Georgia',
		association: 'GHSA',
		status: 'allowed',
		summary: 'Allowed since 2023, with rules on school marks, categories and reporting.',
	},
	{
		code: 'FL',
		name: 'Florida',
		association: 'FHSAA',
		status: 'allowed',
		summary: 'Allowed since 2024, with rules on school marks, banned categories and recruiting.',
	},
	{
		code: 'OH',
		name: 'Ohio',
		association: 'OHSAA',
		status: 'allowed',
		summary: 'Members approved high school NIL in November 2025. Rules on school marks and categories apply.',
	},
	{
		code: 'MI',
		name: 'Michigan',
		association: 'MHSAA',
		status: 'changing',
		summary: 'Michigan expanded what it calls personal branding activities in early 2026. Read the current rules before any deal.',
	},
	{
		code: 'IN',
		name: 'Indiana',
		association: 'IHSAA',
		status: 'changing',
		summary: 'The board voted to allow NIL, called personal branding, starting with the 2026-27 school year, with no school representation, gambling, alcohol or banned substances, and no ties to recruiting.',
	},
	{
		code: 'TX',
		name: 'Texas',
		association: 'UIL',
		status: 'allowed_with_limits',
		summary: 'A 2025 state law lets athletes 17 or older sign NIL agreements, but reports say no money can be paid until the athlete is enrolled in college. Deals must be disclosed.',
	},
	{
		code: 'AL',
		name: 'Alabama',
		association: 'AHSAA',
		status: 'restricted',
		summary: 'Recent coverage lists Alabama as not allowing high school NIL, with bills proposed to change it. Check before you act.',
	},
	{
		code: 'HI',
		name: 'Hawaii',
		association: 'HHSAA',
		status: 'restricted',
		summary: 'Recent coverage lists Hawaii as not allowing high school NIL. Check before you act.',
	},
	{
		code: 'WY',
		name: 'Wyoming',
		association: 'WHSAA',
		status: 'restricted',
		summary: 'Recent coverage lists Wyoming as not allowing high school NIL. Check before you act.',
	},
]

/** All US states plus DC, for the picker. */
export const US_STATES: ReadonlyArray<{ code: string; name: string }> = [
	['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
	['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'],
	['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'],
	['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'],
	['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
	['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'],
	['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'],
	['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'],
	['PA', 'Pennsylvania'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'],
	['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'],
	['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
].map(([code, name]) => ({ code, name }))

/** Before-you-sign checklist for high school athletes. */
export const HS_BEFORE_YOU_SIGN: ReadonlyArray<{ id: string; label: string }> = [
	{ id: 'hs_read_rules', label: 'Read your state association’s current NIL rules (or ask your athletic director for them).' },
	{ id: 'hs_no_marks', label: 'Make sure the deal uses no school logos, uniforms, mascots or facilities.' },
	{ id: 'hs_no_recruiting', label: 'Make sure the deal is not tied to which school you attend, your stats or playing time.' },
	{ id: 'hs_category', label: 'Check the brand is not in a banned category (alcohol, tobacco, vaping, cannabis, gambling, adult content).' },
	{ id: 'hs_disclose', label: 'Find out if you must disclose the deal, to whom, and by when. Put the date on your calendar.' },
	{ id: 'hs_written', label: 'Get deliverables, dates and payment in writing.' },
	{ id: 'hs_taxes', label: 'Plan for taxes on what you earn.' },
]
