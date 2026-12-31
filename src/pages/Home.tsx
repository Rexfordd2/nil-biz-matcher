import { useState, useEffect } from 'react'
import Button from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { navigate } from '../routes/RootRouter'
import { YOUTUBE_INTRO_VIDEO_ID } from '../config/content'
import { BUILD_ID } from '../lib/buildInfo'
import Observability from '../lib/obs'
import { setOpenGraphTags } from '../lib/metaTags'
import WaitlistForm from '../components/WaitlistForm'
import WaitlistEmbed from '../components/WaitlistEmbed'
import { isDemoMode } from '../config/appMode'
import { hasWaitlistJoined } from '../lib/waitlistState'
import { goToLogin } from '../lib/auth/navigation'
import AuthDebugPanel from '../components/AuthDebugPanel'
import { Wordmark } from '../components/brand/Crest'

export default function Home() {
	const { user } = useAuth()
	const [waitlistConfirmed, setWaitlistConfirmed] = useState(() => {
		return hasWaitlistJoined()
	})

	const embedUrl = import.meta.env.VITE_WAITLIST_EMBED_URL
	const embedTitle = import.meta.env.VITE_WAITLIST_EMBED_TITLE || 'Waitlist signup form'

	// Set Open Graph meta tags
	useEffect(() => {
		setOpenGraphTags({
			title: 'NIL Roster — Recruiting, Relationships, and Opportunity Beyond the Game',
			description: 'Build a verified athlete profile, find the right place to play, grow your professional network, connect with businesses, and carry your audience into what comes next.',
			url: window.location.href,
			type: 'website'
		})
	}, [])

	// Extract UTM params and referral info from URL
	const getUtmParams = () => {
		const params = new URLSearchParams(window.location.search)
		return {
			utm_source: params.get('utm_source') || null,
			utm_medium: params.get('utm_medium') || null,
			utm_campaign: params.get('utm_campaign') || null,
			utm_term: params.get('utm_term') || null,
			utm_content: params.get('utm_content') || null
		}
	}

	function handleConfirmWaitlist() {
		// This is called when user manually confirms they joined via the embed
		// The actual form submission handles persistence via markWaitlistJoined()
		setWaitlistConfirmed(true)
		Observability.log({
			feature: 'ui',
			route: 'landing.waitlist.confirmed',
			status: 'ui_action'
		})
	}

	function handleOpenWaitlistForm() {
		if (embedUrl) {
			window.open(embedUrl, '_blank', 'noopener,noreferrer')
		}
		Observability.log({
			feature: 'ui',
			route: 'landing.waitlist.open',
			status: 'ui_action'
		})
	}

	function handleTryDemo() {
		Observability.log({
			feature: 'ui',
			route: 'landing.cta.demo',
			status: 'ui_action'
		})
		navigate('/demo')
	}

	function handleSaveProgress() {
		Observability.log({
			feature: 'ui',
			route: 'landing.cta.save_progress',
			status: 'ui_action'
		})
		// Scroll to waitlist form
		document.getElementById('waitlist-form')?.scrollIntoView({ behavior: 'smooth' })
	}

	return (
		<div className="min-h-screen">
			<div className="fixed top-2 right-3 text-[10px] text-slate-400" data-testid="build-id">{BUILD_ID}</div>
			<header className="sticky top-0 z-10 bg-background/85 backdrop-blur">
				<div className="mx-auto max-w-6xl px-4 md:px-6 py-4 flex items-center justify-between gap-3">
					<Wordmark />
					<div className="flex items-center gap-2">
						{user ? (
							<Button data-testid="header-dashboard-button" onClick={() => navigate('/app')} className="red-glow">Go to Dashboard</Button>
						) : isDemoMode() ? (
							<Button data-testid="header-save-progress-button" onClick={handleSaveProgress} className="red-glow">Save my progress</Button>
						) : (
							<>
								<Button data-testid="header-signup-button" onClick={() => navigate('/auth/signup')} className="red-glow">Create Account</Button>
								<Button data-testid="header-login-button" onClick={() => goToLogin('/app')} variant="secondary">Log In</Button>
							</>
						)}
					</div>
				</div>
				<div className="rule-double" aria-hidden="true" />
			</header>
			<main className="mx-auto max-w-6xl px-4 md:px-6 py-10 md:py-14 space-y-14 fade-in">
				<section className="text-center space-y-6">
					<div className="eyebrow">For recruits, college athletes and their families</div>
					<h2 data-testid="hero-heading" className="font-serif text-4xl md:text-6xl font-semibold leading-[1.05] tracking-tight text-slate-900 max-w-3xl mx-auto">
						Turn Your Hustle into a Real NIL Game Plan
					</h2>
					<div className="flex items-center justify-center gap-3 text-brand-brass" aria-hidden="true">
						<span className="h-px w-12 bg-brand-brass/60" />
						<span className="font-serif text-sm">✦</span>
						<span className="h-px w-12 bg-brand-brass/60" />
					</div>
					<p className="text-slate-700 text-lg max-w-2xl mx-auto">
						Build your athlete profile, discover local businesses, and track NIL opportunities—all with safety and compliance built in.
					</p>
					<div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
						{isDemoMode() ? (
							<>
								<Button data-testid="try-demo-button" onClick={handleTryDemo} className="red-glow">
									Try Demo
								</Button>
								<Button data-testid="save-progress-button" onClick={handleSaveProgress} variant="secondary">
									Save my progress
								</Button>
							</>
						) : (
							<>
								<Button data-testid="get-started-button" onClick={() => navigate('/auth/signup')} className="red-glow">
									Create Account
								</Button>
								<Button data-testid="login-button" onClick={() => goToLogin('/app')} variant="secondary">
									Log In
								</Button>
							</>
						)}
					</div>
					<p className="text-sm text-slate-500 mt-2">
						{isDemoMode()
							? 'No login required. Save progress with email.'
							: 'Create a free account or log in to open NIL Roster.'}
					</p>
					<div className="aspect-video w-full max-w-3xl mx-auto rounded-xl overflow-hidden border border-border bg-mid shadow-paper ring-1 ring-brand-brass/30 ring-offset-4 ring-offset-background">
						<iframe
							className="w-full h-full"
							src={`https://www.youtube.com/embed/${YOUTUBE_INTRO_VIDEO_ID}`}
							title="NIL Roster Intro"
							frameBorder={0}
							allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
							allowFullScreen
						/>
					</div>
				</section>

				{/* Waitlist Form - only show in DEMO mode */}
				{isDemoMode() && (
					<section id="waitlist-form" className="card p-6 max-w-md mx-auto">
						<h3 className="headline text-xl text-slate-900 mb-3 text-center">Get Early Access</h3>
						{waitlistConfirmed ? (
							<div className="text-center space-y-4">
								<p className="text-green-600 font-medium text-lg">✓ You're on the list</p>
								<p className="text-sm text-gray-600">We'll notify you when NIL Roster launches.</p>
							<div className="flex flex-col gap-2">
								<Button
									onClick={() => goToLogin('/app')}
									className="w-full red-glow"
									data-testid="home-waitlist-success-login"
								>
									Log In
								</Button>
									<Button
										onClick={() => navigate('/demo')}
										variant="secondary"
										className="w-full"
										data-testid="home-waitlist-success-demo"
									>
										Back to Demo
									</Button>
								</div>
							</div>
						) : (
							<WaitlistEmbed source="landing" />
						)}
					</section>
				)}

				<section className="space-y-6">
					<div className="text-center space-y-2">
						<div className="eyebrow">The syllabus</div>
						<h3 data-testid="how-it-works-heading" className="headline text-3xl text-slate-900">How it works</h3>
					</div>
					<ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
						<li className="card card-ruled p-5 md:p-6 flex flex-col gap-2">
							<div className="flex items-baseline justify-between gap-3">
								<span className="eyebrow">NIL 101</span>
								<span className="font-serif text-2xl text-brand-brass/80" aria-hidden="true">01</span>
							</div>
							<div className="font-serif text-xl text-slate-900 font-semibold">1) Learn NIL 101</div>
							<p className="text-slate-700 text-sm leading-relaxed">
								Understand what Name, Image, and Likeness actually means, what’s allowed vs. not, basics of eligibility, disclosures, and taxes. We give plain‑language guides, short videos, and checklists to help you learn the requirements and organize information for school or compliance review.
							</p>
							<p className="text-slate-500 text-sm leading-relaxed">
								We highlight key concepts like pay‑for‑play bans, school policy differences, consent for minors, and why clear ad disclosures matter—so you avoid mistakes that could affect eligibility.
							</p>
						</li>
						<li className="card card-ruled p-5 md:p-6 flex flex-col gap-2">
							<div className="flex items-baseline justify-between gap-3">
								<span className="eyebrow">NIL 120</span>
								<span className="font-serif text-2xl text-brand-brass/80" aria-hidden="true">02</span>
							</div>
							<div className="font-serif text-xl text-slate-900 font-semibold">2) Build a standout profile</div>
							<p className="text-slate-700 text-sm leading-relaxed">
								Showcase your sport, highlights, and story in a brand‑safe way parents and coaches appreciate. Our prompts help you express value clearly so businesses see why you’re a great partner.
							</p>
							<p className="text-slate-500 text-sm leading-relaxed">
								We coach you on content pillars, photos/video, and tone. Add audience stats and strengths so local brands can quickly see fit—and parents/coaches can comfortably support your outreach.
							</p>
						</li>
						<li className="card card-ruled p-5 md:p-6 flex flex-col gap-2">
							<div className="flex items-baseline justify-between gap-3">
								<span className="eyebrow">NIL 210</span>
								<span className="font-serif text-2xl text-brand-brass/80" aria-hidden="true">03</span>
							</div>
							<div className="font-serif text-xl text-slate-900 font-semibold">3) Discover the right partners</div>
							<p className="text-slate-700 text-sm leading-relaxed">
								Match with local businesses that fit your audience and goals. Learn what brands look for and how to present a simple, realistic NIL plan that respects school and state rules.
							</p>
							<p className="text-slate-500 text-sm leading-relaxed">
								We teach evaluation basics: brand safety, audience overlap, seasonality, and category norms. Save notes and reasons to believe—so every pitch feels tailored and professional.
							</p>
						</li>
						<li className="card card-ruled p-5 md:p-6 flex flex-col gap-2">
							<div className="flex items-baseline justify-between gap-3">
								<span className="eyebrow">NIL 240</span>
								<span className="font-serif text-2xl text-brand-brass/80" aria-hidden="true">04</span>
							</div>
							<div className="font-serif text-xl text-slate-900 font-semibold">4) Outreach like a pro</div>
							<p className="text-slate-700 text-sm leading-relaxed">
								Use respectful scripts, email/text templates, and do/don’t checklists to start the conversation the right way—coach and parent‑friendly, compliance‑first, and easy to follow.
							</p>
							<p className="text-slate-500 text-sm leading-relaxed">
								We cover expectations, rates, and scope. For minors, include a parent/guardian. Use clear, honest messaging and keep records of what you sent, promised, and delivered.
							</p>
						</li>
						<li className="card card-ruled p-5 md:p-6 flex flex-col gap-2">
							<div className="flex items-baseline justify-between gap-3">
								<span className="eyebrow">NIL 310</span>
								<span className="font-serif text-2xl text-brand-brass/80" aria-hidden="true">05</span>
							</div>
							<div className="font-serif text-xl text-slate-900 font-semibold">5) Track deals, compliance, and growth</div>
							<p className="text-slate-700 text-sm leading-relaxed">
								Organize offers, tasks, and events with simple notes and disclosures. Our built‑in micro‑lessons help you improve each step so your NIL activity stays smart, safe, and effective.
							</p>
							<p className="text-slate-500 text-sm leading-relaxed">
								Track deliverables, due dates, and consideration (cash/gear/services), plus usage rights and exclusivity. Export a clean log for school reporting and share updates with parents/coaches anytime.
							</p>
						</li>
					</ol>
				</section>

			<section className="text-center">
				{user ? (
					<Button data-testid="footer-dashboard-button" onClick={() => navigate('/app')} className="red-glow">Go to Dashboard</Button>
				) : isDemoMode() ? (
					<div className="flex flex-col items-center justify-center gap-3">
						<Button data-testid="footer-save-progress-button" onClick={handleSaveProgress} className="red-glow">Save my progress</Button>
						<p className="text-sm text-gray-600">No login required. Save progress with email.</p>
					</div>
				) : (
					<div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
						<Button data-testid="footer-get-started-button" onClick={() => navigate('/auth/signup')} className="red-glow">Create Account</Button>
						<Button data-testid="footer-login-button" onClick={() => goToLogin('/app')} variant="secondary">Log In</Button>
					</div>
				)}
			</section>
			</main>
			<footer className="mt-10 py-8">
				<div className="rule-double mb-6" aria-hidden="true" />
				<div className="mx-auto max-w-6xl px-4 md:px-6 text-xs text-slate-500">
					By using NIL Roster, you agree to our <a className="underline" onClick={() => navigate('/terms')}>Terms</a>. <span className="mx-2">•</span>
					<a className="underline" onClick={() => navigate('/status')}>Status</a>
				</div>
			</footer>

			{/* Auth Debug Panel (visible with ?debug=1) */}
			<AuthDebugPanel />
		</div>
	)
}


