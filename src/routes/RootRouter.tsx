import { useEffect, useMemo, useState } from 'react'
import App from '../App'
import Home from '../pages/Home'
import Demo from '../pages/Demo'
import Showcase from '../pages/Showcase'
import SharedPortfolio from '../pages/SharedPortfolio'
import Terms from '../pages/Terms'
import Privacy from '../pages/Privacy'
import Onboarding from '../pages/Onboarding'
import Status from '../pages/Status'
import Waitlist from '../pages/Waitlist'
import Health from '../pages/Health'
import DebugDiscoverRecruiting from '../pages/DebugDiscoverRecruiting'
import DebugBuild from '../pages/DebugBuild'
import DebugPlacesHooks from '../pages/DebugPlacesHooks'
import LoginRoute from '../pages/auth/LoginRoute'
import SignupRoute from '../pages/auth/SignupRoute'
import ResetRoute from '../pages/auth/ResetRoute'
import AuthGate from '../components/AuthGate'
import { supabaseEnvConfigured } from '../lib/supabaseClient'
import { isDebugAccessAllowed } from '../lib/debugAccess'
import { isDemoMode, isBetaMode } from '../config/appMode'
import { useAuth } from '../context/AuthContext'
import RecruitingV2Route from '../pages/RecruitingV2Route'
import RecruitingLegacyRoute from '../pages/RecruitingLegacyRoute'
import { isAppPathname, resolveAppPath } from './appRoutes'
import { isLocalE2EAuthBypassAllowed } from '../config/e2e'

type RouteEntry =
	| { key: 'home' }
	| { key: 'demo' }
	| { key: 'showcase' }
	| { key: 'shared_portfolio' }
	| { key: 'waitlist' }
	| { key: 'login' }
	| { key: 'signup' }
	| { key: 'reset' }
	| { key: 'terms' }
	| { key: 'privacy' }
	| { key: 'onboarding' }
	| { key: 'status' }
	| { key: 'health' }
	| { key: 'app'; subpath: string }
	| { key: 'recruiting' }
	| { key: 'recruiting_legacy' }
	| { key: 'debug_discover_recruiting' }
	| { key: 'debug_build' }
	| { key: 'debug_places_hooks' }
	| { key: 'not_found' }

function parseLocation(pathname: string): RouteEntry {
	if (pathname === '/' || pathname === '') return { key: 'home' }
	if (pathname.startsWith('/demo')) return { key: 'demo' }
	if (pathname === '/showcase') return { key: 'showcase' }
	if (/^\/p\/[A-Za-z0-9]{10,24}\/?$/.test(pathname)) return { key: 'shared_portfolio' }
	if (pathname.startsWith('/waitlist')) return { key: 'waitlist' }
	if (pathname.startsWith('/auth/login')) return { key: 'login' }
	if (pathname.startsWith('/auth/signup')) return { key: 'signup' }
	if (pathname.startsWith('/terms')) return { key: 'terms' }
	if (pathname.startsWith('/privacy')) return { key: 'privacy' }
	if (pathname.startsWith('/app')) return { key: 'app', subpath: pathname.slice('/app'.length) || '/' }
	if (pathname === '/recruiting/legacy') return { key: 'recruiting_legacy' }
	if (pathname.startsWith('/recruiting')) return { key: 'recruiting' }
	if (pathname.startsWith('/onboarding')) return { key: 'onboarding' }
	if (pathname.startsWith('/auth/reset')) return { key: 'reset' }
	if (pathname.startsWith('/status')) return { key: 'status' }
	if (pathname.startsWith('/health')) return { key: 'health' }
	if (pathname === '/debug/discover-recruiting') return { key: 'debug_discover_recruiting' }
	if (pathname === '/debug/build') return { key: 'debug_build' }
	if (pathname === '/debug/places-hooks') return { key: 'debug_places_hooks' }
	// Unknown route - will redirect to home
	return { key: 'not_found' }
}

export function navigate(to: string, replace: boolean = false) {
	// Debug navigation is noisy; restrict to explicit auth debugging
	const DEBUG_AUTH = import.meta.env.DEV || window.location.search.includes('debugAuth=1')
	if (DEBUG_AUTH) console.log('[router] navigate', { to, replace })
	if (replace) {
		window.history.replaceState({}, '', to)
	} else {
		window.history.pushState({}, '', to)
	}
	window.dispatchEvent(new PopStateEvent('popstate'))
}

export default function RootRouter() {
	// Single authoritative pathname + one popstate subscription for app routing.
	const [pathname, setPathname] = useState(() => window.location.pathname)
	const loc = useMemo(() => parseLocation(pathname), [pathname])
	const { user, initializing } = useAuth()

	useEffect(() => {
		function onPop() {
			setPathname(window.location.pathname)
		}
		window.addEventListener('popstate', onPop)
		return () => window.removeEventListener('popstate', onPop)
	}, [])

	// Redirect effect: handle unknown routes, denied debug routes, app defaults, and app mode restrictions
	useEffect(() => {
		const hasDebugAccess = isDebugAccessAllowed(window.location.search)
		const isDebugRoute = loc.key === 'debug_discover_recruiting' || loc.key === 'debug_build' || loc.key === 'debug_places_hooks'
		let shouldRedirect = loc.key === 'not_found' || (isDebugRoute && !hasDebugAccess)
		let redirectTarget = '/'

		// APP_MODE restrictions
		if (isDemoMode()) {
			// In DEMO mode: redirect /app to /demo
			if (loc.key === 'app') {
				shouldRedirect = true
				redirectTarget = '/demo'
			}
		} else if (isBetaMode()) {
			// In BETA mode: redirect /demo to /
			if (loc.key === 'demo') {
				shouldRedirect = true
				redirectTarget = '/'
			}
		}

		// Canonical /app defaults and unknown /app fallback (non-demo only)
		if (!shouldRedirect && loc.key === 'app' && isAppPathname(pathname)) {
			const resolved = resolveAppPath(pathname)
			if (resolved.redirectTo && pathname !== resolved.redirectTo) {
				shouldRedirect = true
				redirectTarget = resolved.redirectTo
			}
		}

		if (shouldRedirect && pathname !== redirectTarget) {
			navigate(redirectTarget, true)
		}
	}, [loc, pathname])

	// Auth guard: protect /app route when not in PUBLIC_MODE
	// Note: Now handled by rendering AuthGate instead of redirecting
	// Keeping this effect for future non-PUBLIC_MODE scenarios if needed
	useEffect(() => {
		// No redirect needed - AuthGate renders in place for unauthenticated users
		// This effect is now a no-op but kept for structure
	}, [loc, user, initializing])

	const outlet = useMemo(() => {
		// Check debug access for debug routes
		const hasDebugAccess = isDebugAccessAllowed(window.location.search)

		switch (loc.key) {
			case 'home':
				return <Home />
			case 'demo':
				return <Demo />
			case 'showcase':
				return <Showcase />
			case 'shared_portfolio':
				return <SharedPortfolio />
			case 'waitlist':
				return <Waitlist />
			case 'health':
				return <Health />
			case 'debug_discover_recruiting':
				// Protect debug routes: redirect to / (handled by effect above)
				if (!hasDebugAccess) {
					return <Home />
				}
				return <DebugDiscoverRecruiting />
			case 'debug_build':
				// Protect debug routes: redirect to / (handled by effect above)
				if (!hasDebugAccess) {
					return <Home />
				}
				return <DebugBuild />
			case 'debug_places_hooks':
				// Protect debug routes: redirect to / (handled by effect above)
				if (!hasDebugAccess) {
					return <Home />
				}
				return <DebugPlacesHooks />
			case 'login':
				return <LoginRoute />
			case 'signup':
				return <SignupRoute />
			case 'terms':
				return <Terms />
			case 'privacy':
				return <Privacy />
			case 'onboarding':
				return <Onboarding />
		case 'reset':
			return <ResetRoute />
		case 'status':
			return <Status />
		case 'recruiting':
			return <RecruitingV2Route />
		case 'recruiting_legacy':
			return <RecruitingLegacyRoute />
		case 'app':
			// Render app shell under /app/* - show AuthGate if not authenticated
			// If authenticated or still initializing, render the app
			// Local E2E bypass is loopback-only even if the Vite flag is baked in.
			if (!user && !initializing && !isLocalE2EAuthBypassAllowed()) {
				return <AuthGate returnTo={pathname} />
			}
			return <App pathname={pathname} />
			case 'not_found':
				// Unknown route: redirect to / (handled by effect above)
				return <Home />
			default:
				return <Home />
		}
	}, [loc, pathname, user, initializing])

	return (
		<div className="min-h-screen bg-background text-foreground">
			{import.meta.env.DEV && !supabaseEnvConfigured && (
				<div className="fixed top-0 left-0 right-0 z-50 bg-amber-500/10 border-b border-amber-400/40 text-amber-200 text-xs px-3 py-2">
					<span className="font-semibold">Supabase not configured</span> — set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (DEV only banner)
				</div>
			)}
			{outlet}
		</div>
	)
}
