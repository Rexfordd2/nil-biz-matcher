import { usePageTitle } from '../hooks/usePageTitle'
import { TERMS_VERSION } from '../constants/legal'
import { BUILD_ID } from '../lib/buildInfo'

const BUILD_TIME: string = (import.meta.env.VITE_BUILD_TIME as string) || 'unknown'
const ENV_MODE: string = (import.meta.env.VITE_ENV as string) || (import.meta.env.PROD ? 'prod' : import.meta.env.MODE || 'dev')

// Public page: it must not probe Supabase, read the session, or echo request details.
const LIVE_FEATURES: string[] = [
	'Public homepage with an overview of how NIL Roster works',
	'The app opens after you create a free account or log in',
	'Terms of Use and Privacy Notice, accepted at signup',
	'Role selection, with guardian acknowledgment for minors',
	'Getting-started guide you can reopen at any time',
	'Password reset by email',
	'Disclaimers on the Vendor Directory and NIL Hub',
	'Training log, found under Extras'
]

// Edit this array whenever we need to communicate beta limitations
const KNOWN_LIMITATIONS: string[] = [
	'Vendor discovery covers local search only; national brands are not included yet',
	'Email and SMS notifications are basic, with few preferences',
	'Some educational pages are short and still being expanded'
]

export default function Status() {
	usePageTitle('Current Site Status | NIL Roster')
	return (
		<main className="mx-auto max-w-3xl px-4 md:px-6 py-10 space-y-8">
			<header>
				<h1 className="text-3xl font-bold mb-2">Current Site Status</h1>
				<p className="text-sm text-foreground/70">
					Build <span className="font-mono">{BUILD_ID}</span> • {BUILD_TIME} • Terms {TERMS_VERSION} • Env {ENV_MODE}
				</p>
			</header>

			<section className="space-y-2">
				<h2 className="text-xl font-semibold">Live Features</h2>
				<ul className="list-disc pl-6 space-y-1 text-gray-700">
					{LIVE_FEATURES.map((item, idx) => (
						<li key={idx}>{item}</li>
					))}
				</ul>
			</section>

			<section className="space-y-2">
				<h2 className="text-xl font-semibold">Known limitations / Beta</h2>
				{KNOWN_LIMITATIONS.length === 0 ? (
					<p className="text-gray-600">No known limitations at this time.</p>
				) : (
					<ul className="list-disc pl-6 space-y-1 text-gray-700">
						{KNOWN_LIMITATIONS.map((item, idx) => (
							<li key={idx}>{item}</li>
						))}
					</ul>
				)}
			</section>

			<section>
				<p className="text-sm text-gray-600">
					Need help?{' '}
					<a className="underline" href="https://athletehouze.com" target="_blank" rel="noreferrer">
						Contact Athlete Houze
					</a>
					.
				</p>
			</section>
		</main>
	)
}
