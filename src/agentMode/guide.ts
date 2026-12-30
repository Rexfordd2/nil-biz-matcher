import { APP_ROUTES } from '../routes/appRoutes.js'

/**
 * Guidance so athletes don't get stuck: what each NIL Roster area is for,
 * goal ideas for the page they're on, and a step-by-step tour. Written by us,
 * not the model, so it is the same every time and costs nothing to show.
 */

export type AgentArea = {
	path: string
	label: string
	detail: string
	ideas: readonly string[]
	/** Shown on the tour. Unfinished areas stay out of it. */
	tour: boolean
}

/** In menu order. Only paths that exist in APP_ROUTES are used. */
const AREAS: readonly AgentArea[] = [
	{
		path: '/app/today',
		label: 'Today',
		detail: 'Your plays, targets and next steps in one place.',
		ideas: ['What should I work on this week?', 'Show my suggested plays', 'Open my Athlete Passport'],
		tour: true,
	},
	{
		path: '/app/today/welcome',
		label: 'Welcome',
		detail: 'The short video and the rules to read before you start.',
		ideas: ['Show me the rules to read first', 'Open Today'],
		tour: false,
	},
	{
		path: '/app/passport/profile',
		label: 'Athlete Passport: profile',
		detail: 'Your sport, school, stats and story. Coaches, brands and family see what you put here.',
		ideas: ['Find what my profile is missing', 'Help me fill in my sport and school', 'Preview my public profile'],
		tour: true,
	},
	{
		path: '/app/passport/public',
		label: 'Athlete Passport: public profile',
		detail: 'How your profile looks to others. You can export it as a PDF from here.',
		ideas: ['Show how my profile looks to coaches', 'Show me where to export my profile PDF', 'Open my profile to edit it'],
		tour: true,
	},
	{
		path: '/app/recruiting/search',
		label: 'Recruiting: search',
		detail: 'Find programs that fit you by sport, division and place, and shortlist them.',
		ideas: ['Search for programs that fit me', 'Show my shortlist', 'Open my recruiting board'],
		tour: true,
	},
	{
		path: '/app/recruiting/desk',
		label: 'Recruiting: desk',
		detail: 'Compare offers, see when coaches can first contact you, plan visits and watch transfer windows.',
		ideas: ['When can coaches first contact me?', 'Help me compare my offers', 'Show my visit plan'],
		tour: true,
	},
	{
		path: '/app/recruiting/board',
		label: 'Recruiting: board',
		detail: 'Your target schools and where each one stands.',
		ideas: ['Show the schools on my board', 'Which schools need a follow-up?', 'Open Recruiting search'],
		tour: true,
	},
	{
		path: '/app/recruiting/blast',
		label: 'Recruiting: outreach',
		detail: 'Draft messages to coaches. You review and send them yourself.',
		ideas: ['Help me start a message to a coach', 'Show my saved drafts', 'Open my recruiting board'],
		tour: true,
	},
	{
		path: '/app/opportunities/pipeline',
		label: 'Opportunities: pipeline',
		detail: 'Every brand and business conversation, from first idea to signed deal.',
		ideas: ['Show my open opportunities', 'What is my next step on each one?', 'Open Deals'],
		tour: true,
	},
	{
		path: '/app/opportunities/businesses',
		label: 'Opportunities: businesses',
		detail: 'Local businesses you are tracking as possible partners.',
		ideas: ['Show the businesses I saved', 'Help me add a local business', 'Open Matches'],
		tour: true,
	},
	{
		path: '/app/opportunities/discover',
		label: 'Opportunities: discover',
		detail: 'Find businesses near you that could fit an NIL deal.',
		ideas: ['Find businesses near me', 'Open Matches', 'Open my pipeline'],
		tour: true,
	},
	{
		path: '/app/opportunities/matches',
		label: 'Opportunities: matches',
		detail: 'Businesses ranked by how well they fit you, with a reason for each.',
		ideas: ['Show my best matches', 'Why is the top match a good fit?', 'Open Discover'],
		tour: true,
	},
	{
		path: '/app/opportunities/deals',
		label: 'Opportunities: deals',
		detail: 'Each deal with its deliverables, payments and documents, plus the compliance kit: NIL Go report dates, a self-check, a tax summary and a log you can print.',
		ideas: ['Show my deals', 'Which NIL Go report is due next?', 'Show my compliance log'],
		tour: true,
	},
	{
		path: '/app/opportunities/events',
		label: 'Opportunities: events',
		detail: 'Plan appearances, camps and signings.',
		ideas: ['Show my upcoming events', 'Help me plan an event', 'Open Deals'],
		tour: true,
	},
	{
		path: '/app/learn/nil-hub',
		label: 'Learn: NIL Hub',
		detail: 'Money readiness, education and compliance basics.',
		ideas: ['Show the money readiness checklist', 'What should I know before my first deal?', 'Open NIL rules'],
		tour: true,
	},
	{
		path: '/app/learn/agent-check',
		label: 'Learn: agent check',
		detail: 'Check an agent or adviser before anyone signs: registration, fees and warning signs.',
		ideas: ['Help me check an agent', 'What fees are normal for an agent?', 'Open State rules'],
		tour: true,
	},
	{
		path: '/app/learn/state-rules',
		label: 'Learn: state rules',
		detail: 'High school NIL rules for your state.',
		ideas: ['Show the NIL rules for my state', 'Can high school athletes in my state do NIL?', 'Open Family brief'],
		tour: true,
	},
	{
		path: '/app/learn/family-brief',
		label: 'Learn: family brief',
		detail: 'A one-page summary for parents and guardians, with the steps they take for an athlete under 18.',
		ideas: ['Show the family brief', 'What does my parent need to do?', 'Open Agent check'],
		tour: true,
	},
	{
		path: '/app/learn/guidelines',
		label: 'Learn: rules and guidelines',
		detail: 'How to protect your eligibility and what you are really trading.',
		ideas: ['Summarize the rules on this page', 'What protects my eligibility?', 'Open Resources'],
		tour: true,
	},
	{
		path: '/app/learn/resources',
		label: 'Learn: resources',
		detail: 'Guides and tools for NIL and recruiting.',
		ideas: ['Show me the resources here', 'Open the vendor directory', 'Open NIL Hub'],
		tour: true,
	},
	{
		path: '/app/learn/vendors',
		label: 'Learn: trusted partners',
		detail: 'Vetted partners like tax and legal help.',
		ideas: ['Show the trusted partners', 'Find tax help', 'Open Resources'],
		tour: true,
	},
]

const KNOWN_PATHS: ReadonlySet<string> = new Set(APP_ROUTES.map(route => route.path))

export function agentAreas(): AgentArea[] {
	return AREAS.filter(area => KNOWN_PATHS.has(area.path))
}

export type TourStop = AgentArea

export function tourStops(): TourStop[] {
	return agentAreas().filter(area => area.tour)
}

function matchArea(pathname: string, areas: readonly AgentArea[]): AgentArea | null {
	const path = (pathname.split(/[?#]/)[0] ?? '').replace(/\/$/, '')
	let best: AgentArea | null = null
	for (const area of areas) {
		if ((path === area.path || path.startsWith(`${area.path}/`)) && (!best || area.path.length > best.path.length)) {
			best = area
		}
	}
	return best
}

/** Up to three goal ideas for the page the athlete is on. */
export function goalIdeasForPath(pathname: string): string[] {
	const areas = agentAreas()
	const area = matchArea(pathname, areas) ?? areas[0]
	return [...(area?.ideas ?? [])].slice(0, 3)
}

export function tourIndexForPath(pathname: string, stops: readonly TourStop[]): number {
	const area = matchArea(pathname, stops)
	return area ? stops.indexOf(area) : -1
}

/** One line per area for the planner prompt, so it knows where things live. */
export function areaMapForPrompt(): string {
	return agentAreas()
		.map(area => `- ${area.path}: ${area.label}. ${area.detail}`)
		.join('\n')
}

/** Cleans next-step ideas from the model before they become chips. */
export function cleanSuggestions(raw: readonly string[] | undefined): string[] {
	if (!raw) return []
	const seen = new Set<string>()
	const out: string[] = []
	for (const item of raw) {
		const text = item.replace(/\s+/g, ' ').trim().replace(/[<>]/g, '').slice(0, 80)
		if (!text || /https?:|www\.|password|card number|@/i.test(text)) continue
		const key = text.toLowerCase()
		if (seen.has(key)) continue
		seen.add(key)
		out.push(text)
		if (out.length === 3) break
	}
	return out
}
