import type { AtlasEntity, AtlasOrgType } from './types'

export const ORG_TYPE_LABEL: Record<AtlasOrgType, string> = {
	brand: 'Brands',
	'local-business': 'Local businesses',
	nonprofit: 'Nonprofits',
	booster: 'Booster clubs',
	alumni: 'Alumni groups',
	collective: 'NIL collectives',
	agency: 'Agencies',
	event: 'Events and camps',
	'open-call': 'Open calls',
	school: 'Schools',
}

export const ORG_TYPE_ONE: Record<AtlasOrgType, string> = {
	brand: 'Brand',
	'local-business': 'Local business',
	nonprofit: 'Nonprofit',
	booster: 'Booster club',
	alumni: 'Alumni group',
	collective: 'Collective',
	agency: 'Agency',
	event: 'Event',
	'open-call': 'Open call',
	school: 'School',
}

/** One line on why an athlete would look at this kind of group. */
export const ORG_TYPE_HINT: Record<AtlasOrgType, string> = {
	brand: 'Regional and national companies with marketing budgets.',
	'local-business': 'Shops, gyms, restaurants and services near you. Often the fastest first deal.',
	nonprofit: 'Causes that pay for appearances, camps and spokesperson work.',
	booster: 'Parents and fans who fund a program, often through NIL.',
	alumni: 'Graduates who hire, mentor and sponsor athletes from their school.',
	collective: 'Groups that pool money to pay a school\'s athletes for NIL.',
	agency: 'Marketing agencies and marketplaces that place athletes in campaigns.',
	event: 'Tournaments, camps and clinics that need coaches and names.',
	'open-call': 'Anyone posting that they want an ambassador, spokesperson or sponsor.',
	school: 'Programs you could play for.',
}

/** The kinds of NIL pay this app helps an athlete chase. */
export const DEAL_TYPES = [
	'Endorsement',
	'Sponsorship',
	'Spokesperson',
	'Brand ambassador',
	'Social posts',
	'Appearances',
	'Camps and lessons',
	'Autographs',
	'Merch and licensing',
	'Group licensing',
	'Affiliate codes',
	'Equity or revenue share',
	'Collective payments',
	'Speaking',
	'Content creation',
] as const

const DEALS_BY_TYPE: Record<AtlasOrgType, string[]> = {
	brand: ['Endorsement', 'Social posts', 'Brand ambassador', 'Affiliate codes'],
	'local-business': ['Appearances', 'Social posts', 'Brand ambassador', 'Autographs'],
	nonprofit: ['Spokesperson', 'Appearances', 'Camps and lessons', 'Speaking'],
	booster: ['Collective payments', 'Appearances', 'Autographs'],
	alumni: ['Sponsorship', 'Speaking', 'Appearances'],
	collective: ['Collective payments', 'Appearances', 'Social posts', 'Merch and licensing'],
	agency: ['Social posts', 'Content creation', 'Endorsement'],
	event: ['Camps and lessons', 'Appearances', 'Autographs'],
	'open-call': ['Spokesperson', 'Brand ambassador', 'Sponsorship'],
	school: [],
}

const RULES: Array<[RegExp, AtlasOrgType]> = [
	[/collective/i, 'collective'],
	[/booster/i, 'booster'],
	[/alumni|alumnae|graduate association/i, 'alumni'],
	[/non-?profit|charit|foundation|501\s*\(?c\)?|ministry|church|youth club|boys\s*&?\s*girls/i, 'nonprofit'],
	[/agency|marketing firm|marketplace|management/i, 'agency'],
	[/camp|clinic|tournament|event|combine|showcase/i, 'event'],
	[/hiring|job|open call|seeking|ambassador wanted|spokesperson wanted/i, 'open-call'],
]

/** Reads a group's type from its category and name, falling back on its reach. */
export function inferOrgType(e: Pick<AtlasEntity, 'kind' | 'category' | 'name' | 'level'>): AtlasOrgType {
	if (e.kind === 'school') return 'school'
	const text = `${e.category || ''} ${e.name || ''}`
	for (const [re, t] of RULES) if (re.test(text)) return t
	return e.level === 'National' || e.level === 'Regional' ? 'brand' : 'local-business'
}

export function orgTypeOf(e: AtlasEntity): AtlasOrgType {
	return e.orgType || inferOrgType(e)
}

export function dealTypesOf(e: AtlasEntity): string[] {
	return e.dealTypes?.length ? e.dealTypes : DEALS_BY_TYPE[orgTypeOf(e)]
}
