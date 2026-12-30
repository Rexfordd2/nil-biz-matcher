import React, { useEffect, useState } from 'react'
import DisclaimerBanner from '../components/DisclaimerBanner'
import {
	FINANCE_CHECKLIST_ITEMS,
	type FinanceChecklistState,
	loadFinanceChecklist,
	saveFinanceChecklist,
} from '../utils/financeChecklist'
import MoneyCourse from '../components/family/MoneyCourse'
import { useFamilySettings } from '../hooks/useFamilySettings'
import { isMinorsModeOn } from '../utils/familySettings'
import { GUARDIAN_REVIEW_STEP } from '../data/minorsMode'
import { FAMILY_PATHS } from '../routes/appRoutes'
import type { AthleteProfile } from '../types'

type Props = {
	athlete?: AthleteProfile | null
	onNavigate?: (path: string) => void
}

const PROTECT_CARDS: Array<{ code: string; title: string; line: string; path: string; slug: string }> = [
	{ code: 'Desk 1', title: 'Agent and adviser check', line: 'Red flags to spot and questions to ask before you sign with anyone.', path: FAMILY_PATHS.agentCheck, slug: 'agent-check' },
	{ code: 'Desk 2', title: 'State high school rules', line: 'What your state allows and a before-you-sign checklist.', path: FAMILY_PATHS.stateRules, slug: 'state-rules' },
	{ code: 'Desk 3', title: 'Family brief', line: 'A printable summary for parents and guardians to keep.', path: FAMILY_PATHS.familyBrief, slug: 'family-brief' },
]

/** The NIL Hub page introduces NIL basics and links to deeper resources,
 *  including the Skool community, NIL education articles, and rules/guidelines.
 */
export default function NILHub({ athlete, onNavigate }: Props) {
	const [family] = useFamilySettings()
	const minorsMode = isMinorsModeOn(family, athlete?.schoolLevel)
	const [checklist, setChecklist] = useState<FinanceChecklistState>(() => loadFinanceChecklist())

	useEffect(() => {
		saveFinanceChecklist(checklist)
	}, [checklist])

	function toggleItem(key: keyof FinanceChecklistState, checked: boolean) {
		setChecklist((prev) => ({ ...prev, [key]: checked }))
	}

	return (
		<main className="container py-8 px-4 mx-auto">
			<div className="mb-4">
				<DisclaimerBanner />
			</div>
			<h1 className="text-3xl font-bold mb-4">NIL Hub</h1>
			<p className="mb-6">
				Welcome to your NIL Hub – a curated set of resources to help you understand
				Name, Image, and Likeness, build your brand responsibly, and connect with
				other athletes and parents. Always involve a parent, guardian or coach
				when exploring NIL opportunities.
			</p>

			<section className="mb-8" data-testid="nil-money-readiness">
				<h2 className="text-2xl font-semibold mb-2">NIL Money Readiness</h2>
				<p className="mb-3 text-gray-300">
					Keep the basic records and habits that make it easier to understand payments,
					expenses, taxes, and professional support.
				</p>
				<ul className="space-y-2 text-sm">
					{FINANCE_CHECKLIST_ITEMS.map((item) => (
						<li key={item.key} className="flex items-start gap-2">
							<input
								id={`finance-check-${item.key}`}
								type="checkbox"
								checked={!!checklist[item.key]}
								onChange={(e) => toggleItem(item.key, e.target.checked)}
								data-testid={`finance-check-${item.key}`}
								className="mt-1"
							/>
							<label htmlFor={`finance-check-${item.key}`}>{item.label}</label>
						</li>
					))}
					{minorsMode && (
						<li className="flex items-start gap-2" data-testid="finance-guardian-step">
							<span aria-hidden="true" className="mt-0.5 text-brand-brassDeep">§</span>
							<span>{GUARDIAN_REVIEW_STEP.label}</span>
						</li>
					)}
				</ul>
				<p className="text-xs text-gray-400 mt-3">
					This is educational preparation only — not legal, tax, accounting, or investment advice.
					Ask a qualified professional when income begins.
				</p>
			</section>

			<div className="mb-8">
				<MoneyCourse minorsMode={minorsMode} />
			</div>

			<section className="mb-8 space-y-3" data-testid="nil-protect-yourself">
				<div>
					<div className="eyebrow">Family & protection</div>
					<h2 className="text-2xl font-semibold">Protect yourself before you sign</h2>
				</div>
				<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
					{PROTECT_CARDS.map((c) => (
						<button
							key={c.slug}
							type="button"
							onClick={() => onNavigate?.(c.path)}
							disabled={!onNavigate}
							data-testid={`nil-protect-${c.slug}`}
							className="card card-ruled text-left p-4 hover:border-brand-brass transition-colors"
						>
							<div className="eyebrow">{c.code}</div>
							<div className="font-serif text-lg text-slate-900 mt-1">{c.title}</div>
							<p className="text-sm text-slate-700 mt-1">{c.line}</p>
						</button>
					))}
				</div>
			</section>

			<section className="mb-8">
				<h2 className="text-2xl font-semibold mb-2">Join our Skool Community</h2>
				<p className="mb-3">
					We host a private community on Skool where athletes and parents can ask
					questions, share experiences, and access step‑by‑step NIL education.
				</p>
				<a
					href="https://www.skool.com/velox-3694/about?ref=ba7d"
					target="_blank"
					rel="noopener noreferrer"
					className="inline-block bg-red-600 text-white py-2 px-4 rounded"
				>
					Join the Community
				</a>
			</section>

			<section className="mb-8">
				<h2 className="text-2xl font-semibold mb-2">NIL Education & Compliance</h2>
				<ul className="list-disc pl-5 space-y-2">
					<li>
						<a
							href="https://nilassist.ncaa.org/student-athletes/"
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 underline"
						>
							NCAA NIL Assist education hub
						</a>
					</li>
					<li>
						<a
							href="https://www.nilnetwork.com/7-free-ways-to-support-your-athletes-in-nil/"
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 underline"
						>
							NIL Network – Free NIL resources
						</a>
					</li>
					<li>
						<a
							href="https://nillawreport.com/product/student-athlete-nil-checklist/"
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 underline"
						>
							Student‑Athlete NIL Checklist
						</a>
					</li>
				</ul>
			</section>

			<section className="mb-8">
				<h2 className="text-2xl font-semibold mb-2">Brand Building & Marketing</h2>
				<ul className="list-disc pl-5 space-y-2">
					<li>
						<a
							href="https://nilclub.com/blog/athlete-influencer-marketing-that-works-how-brands-and-athletes-grow-together-on-nil"
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 underline"
						>
							NIL Club – Athlete influencer marketing that works
						</a>
					</li>
					<li>
						<a
							href="https://www.launchpointhq.com/blog/the-complete-guide-to-nil-influencer-marketing"
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 underline"
						>
							LaunchPoint HQ – NIL Influencer Marketing Guide
						</a>
					</li>
				</ul>
			</section>

			<section className="mb-8">
				<h2 className="text-2xl font-semibold mb-2">Tools & Checklists</h2>
				<ul className="list-disc pl-5 space-y-2">
					<li>
						<a
							href="https://influencermarketinghub.com/free-influencer-marketing-tools/"
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 underline"
						>
							Free influencer marketing tools
						</a>
					</li>
					<li>
						<a
							href="https://nilresourcecenter.org/nil-playbook"
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 underline"
						>
							NIL Resource Center – NIL Playbook
						</a>
					</li>
				</ul>
			</section>

			<section>
				<h2 className="text-2xl font-semibold mb-2">Next Steps</h2>
				<p>
					Ready to put your learning into action? Create your athlete profile from
					the “Athlete” tab or explore our deal, content, and recruiting tools from
					the navigation bar above.
				</p>
			</section>
		</main>
	)
}
