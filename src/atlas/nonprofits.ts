import { supabase } from '../lib/supabaseClient'

/**
 * Search the IRS list of tax-exempt groups (the Exempt Organizations Business Master File),
 * loaded into the nonprofit_orgs table. Community foundations, youth sports groups and
 * civic clubs on it often sponsor local athletes.
 */

export type NonprofitOrg = {
	ein: string
	name: string
	city?: string
	state?: string
	zip?: string
	nteeCode?: string
	revenueAmount?: number
}

/** NTEE categories that most often back athletes, with the code prefix to search. */
export const NONPROFIT_FOCUS: { id: string; label: string; ntee?: string }[] = [
	{ id: 'all', label: 'All' },
	{ id: 'sports', label: 'Sports and recreation', ntee: 'N' },
	{ id: 'youth', label: 'Youth development', ntee: 'O' },
	{ id: 'education', label: 'Education and schools', ntee: 'B' },
	{ id: 'community', label: 'Community foundations', ntee: 'T' },
	{ id: 'civic', label: 'Civic clubs (Rotary, Lions)', ntee: 'S' },
	{ id: 'health', label: 'Health', ntee: 'E' },
]

export const US_STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'PR', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY']

export function nonprofitSearchEnabled(): boolean {
	return import.meta.env.VITE_ENABLE_NONPROFIT_SEARCH === 'true' && Boolean(supabase)
}

export type NonprofitQuery = { state: string; city?: string; name?: string; focus?: string; limit?: number }

const UNSAFE = new Set(['%', '_', '*', ',', '(', ')', '.', '\\', '"', "'", ':', ';'])

/** Drops the characters that mean something in a LIKE pattern or a PostgREST filter. */
export function cleanTerm(v: string | undefined, max = 60): string {
	const kept = Array.from(v || '')
		.map(ch => (UNSAFE.has(ch) ? ' ' : ch))
		.join('')
	return kept.replace(/\s+/g, ' ').trim().slice(0, max)
}

/** The IRS stores EINs as 9 digits. Shown as 12-3456789. */
export function formatEin(ein: string): string {
	const d = ein.replace(/\D/g, '')
	return d.length === 9 ? `${d.slice(0, 2)}-${d.slice(2)}` : ein
}

/** A public page with the group's filings, so the athlete can see who runs it before reaching out. */
export function nonprofitProfileUrl(ein: string): string {
	return `https://projects.propublica.org/nonprofits/organizations/${ein.replace(/\D/g, '')}`
}

/** The two-letter state at the end of "City, ST", if there is one. */
export function stateFromArea(area: string | undefined): string | undefined {
	const m = /,\s*([A-Za-z]{2})\s*$/.exec(area || '')
	const st = m?.[1]?.toUpperCase()
	return st && US_STATES.includes(st) ? st : undefined
}

export async function searchNonprofits(q: NonprofitQuery): Promise<NonprofitOrg[]> {
	if (!supabase) return []
	const state = q.state.toUpperCase()
	if (!US_STATES.includes(state)) return []
	let query = supabase.from('nonprofit_orgs').select('ein,name,city,state,zip,ntee_code,revenue_amount').eq('state', state)
	const city = cleanTerm(q.city, 40).toUpperCase()
	if (city) query = query.eq('city', city)
	const name = cleanTerm(q.name)
	if (name) query = query.ilike('name', `%${name}%`)
	const ntee = NONPROFIT_FOCUS.find(f => f.id === q.focus)?.ntee
	if (ntee) query = query.like('ntee_code', `${ntee}%`)
	const { data, error } = await query.order('revenue_amount', { ascending: false, nullsFirst: false }).limit(Math.min(Math.max(q.limit || 40, 1), 100))
	if (error || !data) return []
	return (data as Record<string, unknown>[]).map(r => ({
		ein: String(r.ein),
		name: String(r.name),
		city: (r.city as string) || undefined,
		state: (r.state as string) || undefined,
		zip: (r.zip as string) || undefined,
		nteeCode: (r.ntee_code as string) || undefined,
		revenueAmount: r.revenue_amount == null ? undefined : Number(r.revenue_amount),
	}))
}
