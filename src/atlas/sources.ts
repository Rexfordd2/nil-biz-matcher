import type { AtlasEntity } from './types'
import { orgTypeOf } from './orgTypes'

export type SourceLink = { label: string; note: string; href: string }
export type SourceGroup = { id: string; title: string; links: SourceLink[] }

const enc = encodeURIComponent

function google(q: string): string {
	return `https://www.google.com/search?q=${enc(q)}`
}

const STATE = /\b([A-Z]{2})\b\s*(?:\d{5})?\s*$/

function stateOf(area?: string): string | undefined {
	const m = (area || '').trim().match(STATE)
	return m ? m[1] : undefined
}

/**
 * Places to look for anyone who pays athletes, built as plain search links.
 * Nothing is fetched from these sites; the athlete opens the search they want.
 */
export function sponsorSourceGroups(input: { area?: string; school?: string; sport?: string }): SourceGroup[] {
	const area = (input.area || '').trim()
	const school = (input.school || '').trim()
	const sport = (input.sport || '').trim()
	const near = area ? ` near ${area}` : ''
	const st = stateOf(area)
	const groups: SourceGroup[] = [
		{
			id: 'local',
			title: 'Local businesses',
			links: [
				{ label: 'Google Maps', note: 'Gyms, restaurants and shops around you', href: `https://www.google.com/maps/search/?api=1&query=${enc(`sports businesses${near}`)}` },
				{ label: 'Yelp', note: 'Reviews show who is busy and growing', href: `https://www.yelp.com/search?find_desc=${enc('gyms restaurants sporting goods')}&find_loc=${enc(area)}` },
				{ label: 'Better Business Bureau', note: 'Check a business before you sign', href: `https://www.bbb.org/search?find_text=${enc('sports')}&find_loc=${enc(area)}` },
				{ label: 'SBA small business search', note: 'The SBA\'s own directory of registered small businesses', href: 'https://search.certifications.sba.gov/' },
				{ label: 'Chamber of commerce', note: 'Member lists are warm local leads', href: google(`chamber of commerce member directory${near}`) },
			],
		},
		{
			id: 'community',
			title: 'Nonprofits and community groups',
			links: [
				{ label: 'Nonprofit Explorer', note: 'ProPublica\'s search of IRS nonprofit filings', href: `https://projects.propublica.org/nonprofits/search?q=${enc(sport ? `${sport} youth` : 'youth sports')}${st ? `&state%5Bid%5D=${st}` : ''}` },
				{ label: 'IRS exempt organization search', note: 'Confirm a group is a real nonprofit', href: 'https://apps.irs.gov/app/eos/' },
				{ label: 'Youth sports groups', note: 'Leagues and clubs that hire coaches and clinics', href: google(`youth ${sport || 'sports'} league${near}`) },
			],
		},
		{
			id: 'school',
			title: 'School money',
			links: school
				? [
						{ label: 'Booster club', note: `Who funds ${school} athletics`, href: google(`"${school}" booster club`) },
						{ label: 'Alumni association', note: 'Graduates who sponsor and hire', href: google(`"${school}" alumni association`) },
						{ label: 'NIL collective', note: `Collectives paying ${school} athletes`, href: google(`"${school}" NIL collective`) },
						{ label: 'School NIL page', note: 'The school\'s own NIL rules and contacts', href: google(`"${school}" athletics NIL`) },
					]
				: [
						{ label: 'Booster clubs', note: 'Add your school to your profile to search yours', href: google(`booster club${near}`) },
						{ label: 'NIL collectives', note: 'Collectives paying athletes in your area', href: google(`NIL collective${near}`) },
					],
		},
		{
			id: 'open-calls',
			title: 'Open calls for ambassadors and spokespeople',
			links: [
				{ label: 'Indeed', note: 'Brand ambassador and spokesperson posts', href: `https://www.indeed.com/jobs?q=${enc('athlete brand ambassador')}&l=${enc(area)}` },
				{ label: 'LinkedIn Jobs', note: 'Ambassador, promo and sports marketing roles', href: `https://www.linkedin.com/jobs/search/?keywords=${enc('athlete ambassador')}&location=${enc(area)}` },
				{ label: 'Sponsorship asks', note: 'Businesses posting that they want an athlete', href: google(`"looking for" athlete ambassador OR spokesperson${near}`) },
				{ label: 'Camps and clinics', note: 'Events that need a name and a coach', href: google(`${sport || 'sports'} camp clinic hiring athletes${near}`) },
			],
		},
	]
	return groups.filter(g => g.links.length)
}

/** Where to check one business or school outside its own site. */
export function entitySourceLinks(e: AtlasEntity): SourceLink[] {
	const where = e.place ? ` ${e.place}` : ''
	const type = orgTypeOf(e)
	const out: SourceLink[] = [{ label: 'Google Maps', note: 'Location and reviews', href: `https://www.google.com/maps/search/?api=1&query=${enc(`${e.name}${where}`)}` }]
	if (e.kind === 'business' && type !== 'nonprofit' && type !== 'booster' && type !== 'alumni') {
		out.push({ label: 'Yelp', note: 'What customers say', href: `https://www.yelp.com/search?find_desc=${enc(e.name)}&find_loc=${enc(e.place || '')}` })
		out.push({ label: 'BBB', note: 'Complaints and rating', href: `https://www.bbb.org/search?find_text=${enc(e.name)}&find_loc=${enc(e.place || '')}` })
	}
	if (type === 'nonprofit' || type === 'booster' || type === 'alumni' || type === 'collective') {
		out.push({ label: 'Nonprofit Explorer', note: 'IRS filings, if it files', href: `https://projects.propublica.org/nonprofits/search?q=${enc(e.name)}` })
	}
	out.push({ label: 'LinkedIn', note: 'Who works there', href: `https://www.linkedin.com/search/results/companies/?keywords=${enc(e.name)}` })
	if (e.kind === 'school') out.push({ label: 'NIL collective', note: 'Collectives tied to this school', href: google(`"${e.name}" NIL collective`) })
	return out
}
