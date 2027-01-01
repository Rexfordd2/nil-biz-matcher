/**
 * Canonical NIL Roster application routes under /app/*.
 * Single source of truth for pathname ↔ Tab ↔ parent destination.
 */

export type AppDestination =
	| 'today'
	| 'passport'
	| 'recruiting'
	| 'network'
	| 'opportunities'
	| 'career'
	| 'team'
	| 'learn'
	| 'settings'

/** Existing App.tsx Tab values that can appear in the authenticated shell. */
export type AppTab =
	| 'Welcome'
	| 'Athlete'
	| 'Businesses'
	| 'Atlas'
	| 'Discover'
	| 'Matches'
	| 'Deals'
	| 'Opportunities'
	| 'Events'
	| 'Dashboard'
	| 'Profile Preview'
	| 'Resources'
	| 'Guidelines'
	| 'NIL Hub'
	| 'Vendor Directory'
	| 'Agent Check'
	| 'State Rules'
	| 'Family Brief'
	| 'Recruiting'
	| 'Recruiting Board'
	| 'Recruiting Blast'
	| 'Recruiting Desk'
	| 'Settings'
	| 'Extras'
	| 'Network'
	| 'Career Studio'
	| 'Team Hub'
	| 'Rate Card'
	| 'Contract Check'
	| 'Prospect Board'
	| 'Client Board'
	| 'Sign Up'
	| 'Log In'

export type AppRouteDef = {
	path: string
	tab: AppTab
	destination: AppDestination
}

/** Explicit leaf routes (no redirects). */
export const APP_ROUTES: readonly AppRouteDef[] = [
	{ path: '/app/today', tab: 'Dashboard', destination: 'today' },
	{ path: '/app/today/welcome', tab: 'Welcome', destination: 'today' },

	{ path: '/app/passport/profile', tab: 'Athlete', destination: 'passport' },
	{ path: '/app/passport/public', tab: 'Profile Preview', destination: 'passport' },

	{ path: '/app/recruiting/search', tab: 'Recruiting', destination: 'recruiting' },
	{ path: '/app/recruiting/board', tab: 'Recruiting Board', destination: 'recruiting' },
	{ path: '/app/recruiting/blast', tab: 'Recruiting Blast', destination: 'recruiting' },
	{ path: '/app/recruiting/desk', tab: 'Recruiting Desk', destination: 'recruiting' },

	{ path: '/app/network', tab: 'Network', destination: 'network' },

	{ path: '/app/opportunities/atlas', tab: 'Atlas', destination: 'opportunities' },
	{ path: '/app/opportunities/businesses', tab: 'Businesses', destination: 'opportunities' },
	{ path: '/app/opportunities/discover', tab: 'Discover', destination: 'opportunities' },
	{ path: '/app/opportunities/matches', tab: 'Matches', destination: 'opportunities' },
	{ path: '/app/opportunities/pipeline', tab: 'Opportunities', destination: 'opportunities' },
	{ path: '/app/opportunities/deals', tab: 'Deals', destination: 'opportunities' },
	{ path: '/app/opportunities/events', tab: 'Events', destination: 'opportunities' },

	{ path: '/app/career', tab: 'Career Studio', destination: 'career' },
	{ path: '/app/career/legacy-extras', tab: 'Extras', destination: 'career' },

	{ path: '/app/team', tab: 'Team Hub', destination: 'team' },
	{ path: '/app/team/rate-card', tab: 'Rate Card', destination: 'team' },
	{ path: '/app/team/contract-check', tab: 'Contract Check', destination: 'team' },
	{ path: '/app/team/prospects', tab: 'Prospect Board', destination: 'team' },
	{ path: '/app/team/clients', tab: 'Client Board', destination: 'team' },

	{ path: '/app/learn/nil-hub', tab: 'NIL Hub', destination: 'learn' },
	{ path: '/app/learn/resources', tab: 'Resources', destination: 'learn' },
	{ path: '/app/learn/guidelines', tab: 'Guidelines', destination: 'learn' },
	{ path: '/app/learn/vendors', tab: 'Vendor Directory', destination: 'learn' },
	{ path: '/app/learn/agent-check', tab: 'Agent Check', destination: 'learn' },
	{ path: '/app/learn/state-rules', tab: 'State Rules', destination: 'learn' },
	{ path: '/app/learn/family-brief', tab: 'Family Brief', destination: 'learn' },

	{ path: '/app/settings', tab: 'Settings', destination: 'settings' },
] as const

/** Parent path → default leaf (replaceState). */
export const APP_DEFAULT_REDIRECTS: Readonly<Record<string, string>> = {
	'/app': '/app/today',
	'/app/': '/app/today',
	'/app/passport': '/app/passport/profile',
	'/app/passport/': '/app/passport/profile',
	'/app/recruiting': '/app/recruiting/search',
	'/app/recruiting/': '/app/recruiting/search',
	'/app/opportunities': '/app/opportunities/pipeline',
	'/app/opportunities/': '/app/opportunities/pipeline',
	'/app/learn': '/app/learn/nil-hub',
	'/app/learn/': '/app/learn/nil-hub',
}

export const UNKNOWN_APP_FALLBACK = '/app/today'

export type NavItem = {
	destination: AppDestination
	label: string
	/** Default path when selecting this destination from global nav. */
	path: string
}

export const PRIMARY_NAV: readonly NavItem[] = [
	{ destination: 'today', label: 'Today', path: '/app/today' },
	{ destination: 'passport', label: 'Athlete Passport', path: '/app/passport/profile' },
	{ destination: 'recruiting', label: 'Recruiting', path: '/app/recruiting/search' },
	{ destination: 'network', label: 'Network', path: '/app/network' },
	{ destination: 'opportunities', label: 'Opportunities', path: '/app/opportunities/pipeline' },
	{ destination: 'career', label: 'Career Studio', path: '/app/career' },
	{ destination: 'team', label: 'Team Hub', path: '/app/team' },
]

export const SECONDARY_NAV: readonly NavItem[] = [
	{ destination: 'learn', label: 'Learn & Support', path: '/app/learn/nil-hub' },
	{ destination: 'settings', label: 'Settings', path: '/app/settings' },
]

/** Shared sidebar / mobile menu sections (single definition). */
export function getAppNavSections(): Array<{ title: string; items: Array<{ key: string; label: string; path: string }> }> {
	return [
		{
			title: 'Your Roster',
			items: PRIMARY_NAV.map(n => ({ key: n.destination, label: n.label, path: n.path })),
		},
		{
			title: 'Reference Desk',
			items: SECONDARY_NAV.map(n => ({ key: n.destination, label: n.label, path: n.path })),
		},
	]
}

export type OpportunitiesSubnavItem = {
	path: string
	label: string
	tab: AppTab
}

export const OPPORTUNITIES_SUBNAV: readonly OpportunitiesSubnavItem[] = [
	{ path: '/app/opportunities/pipeline', label: 'Pipeline', tab: 'Opportunities' },
	{ path: '/app/opportunities/atlas', label: 'Atlas', tab: 'Atlas' },
	{ path: '/app/opportunities/businesses', label: 'Businesses', tab: 'Businesses' },
	{ path: '/app/opportunities/discover', label: 'Discover', tab: 'Discover' },
	{ path: '/app/opportunities/matches', label: 'Matches', tab: 'Matches' },
	{ path: '/app/opportunities/deals', label: 'Deals', tab: 'Deals' },
	{ path: '/app/opportunities/events', label: 'Events', tab: 'Events' },
]

export type RecruitingSubnavItem = {
	path: string
	label: string
	tab: AppTab
	/** Stable suffix for data-testid="recruiting-subnav-<key>". */
	key: string
}

export const RECRUITING_SUBNAV: readonly RecruitingSubnavItem[] = [
	{ path: '/app/recruiting/search', label: 'Program search', tab: 'Recruiting', key: 'search' },
	{ path: '/app/recruiting/desk', label: 'Recruiting Desk', tab: 'Recruiting Desk', key: 'desk' },
	{ path: '/app/recruiting/board', label: 'Board', tab: 'Recruiting Board', key: 'board' },
	{ path: '/app/recruiting/blast', label: 'Blast', tab: 'Recruiting Blast', key: 'blast' },
]

/** Family and protection tools (Learn area). */
export const FAMILY_PATHS = {
	agentCheck: '/app/learn/agent-check',
	stateRules: '/app/learn/state-rules',
	familyBrief: '/app/learn/family-brief',
} as const

export type LearnSubnavItem = {
	path: string
	label: string
	slug: string
	tab: AppTab
}

export const LEARN_SUBNAV: readonly LearnSubnavItem[] = [
	{ path: '/app/learn/nil-hub', label: 'NIL Hub', slug: 'nil-hub', tab: 'NIL Hub' },
	{ path: FAMILY_PATHS.agentCheck, label: 'Agent check', slug: 'agent-check', tab: 'Agent Check' },
	{ path: FAMILY_PATHS.stateRules, label: 'State rules', slug: 'state-rules', tab: 'State Rules' },
	{ path: FAMILY_PATHS.familyBrief, label: 'Family brief', slug: 'family-brief', tab: 'Family Brief' },
	{ path: '/app/learn/guidelines', label: 'Guidelines', slug: 'guidelines', tab: 'Guidelines' },
	{ path: '/app/learn/resources', label: 'Resources', slug: 'resources', tab: 'Resources' },
	{ path: '/app/learn/vendors', label: 'Vendors', slug: 'vendors', tab: 'Vendor Directory' },
]

const pathToRoute = new Map(APP_ROUTES.map(r => [r.path, r]))
const tabToPath = new Map(APP_ROUTES.map(r => [r.tab, r.path]))

export type ResolvedAppRoute = {
	pathname: string
	tab: AppTab
	destination: AppDestination
	/** When set, caller should replaceState to this path. */
	redirectTo?: string
	known: boolean
}

function normalizePathname(pathname: string): string {
	if (!pathname) return '/'
	if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1)
	return pathname
}

export function isAppPathname(pathname: string): boolean {
	return pathname === '/app' || pathname.startsWith('/app/')
}

/**
 * Resolve an /app pathname to tab + parent destination.
 * Non-/app paths are not handled here.
 */
export function resolveAppPath(pathname: string): ResolvedAppRoute {
	const raw = pathname || '/'
	const path = normalizePathname(raw)

	if (!isAppPathname(path)) {
		return {
			pathname: path,
			tab: 'Dashboard',
			destination: 'today',
			redirectTo: UNKNOWN_APP_FALLBACK,
			known: false,
		}
	}

	const defaultTarget = APP_DEFAULT_REDIRECTS[path] ?? APP_DEFAULT_REDIRECTS[raw]
	if (defaultTarget) {
		const leaf = pathToRoute.get(defaultTarget)!
		return {
			pathname: path,
			tab: leaf.tab,
			destination: leaf.destination,
			redirectTo: defaultTarget,
			known: true,
		}
	}

	const exact = pathToRoute.get(path)
	if (exact) {
		return {
			pathname: path,
			tab: exact.tab,
			destination: exact.destination,
			known: true,
		}
	}

	// Unknown /app/* → Today (safe, no public 404 loop)
	return {
		pathname: path,
		tab: 'Dashboard',
		destination: 'today',
		redirectTo: UNKNOWN_APP_FALLBACK,
		known: false,
	}
}

export function pathForTab(tab: AppTab): string | null {
	return tabToPath.get(tab) ?? null
}

export function destinationForPath(pathname: string): AppDestination {
	return resolveAppPath(pathname).destination
}

export function navPathForDestination(destination: AppDestination): string {
	const fromPrimary = PRIMARY_NAV.find(n => n.destination === destination)
	if (fromPrimary) return fromPrimary.path
	const fromSecondary = SECONDARY_NAV.find(n => n.destination === destination)
	if (fromSecondary) return fromSecondary.path
	return UNKNOWN_APP_FALLBACK
}
