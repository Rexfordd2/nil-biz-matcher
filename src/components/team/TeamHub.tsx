import { useState } from 'react'
import { load, save } from '../../utils/storage'

export type TeamRole = 'athlete' | 'parent' | 'coach' | 'recruiter' | 'manager' | 'admin'

export const TEAM_PATHS = {
	hub: '/app/team',
	rateCard: '/app/team/rate-card',
	contractCheck: '/app/team/contract-check',
	prospects: '/app/team/prospects',
	clients: '/app/team/clients',
} as const

export type TeamTool = { path: string; title: string; why: string; isNew?: boolean }

export const ROLE_LABEL: Record<TeamRole, string> = {
	athlete: 'Athlete',
	parent: 'Parent or guardian',
	coach: 'Coach',
	recruiter: 'Recruiter',
	manager: 'Manager or agent',
	admin: 'School or club admin',
}

/** What each person in the athlete's corner needs, in the order they usually need it. */
export const ROLE_TOOLS: Record<TeamRole, TeamTool[]> = {
	athlete: [
		{ path: '/app/passport/public', title: 'Share your portfolio', why: 'Send one link, or save a PDF or media kit, to coaches and brands.', isNew: true },
		{ path: TEAM_PATHS.rateCard, title: 'Rate card', why: 'Know what to charge for a post, an appearance or a camp.', isNew: true },
		{ path: TEAM_PATHS.contractCheck, title: 'Contract check', why: 'Spot the terms to ask about before you sign.', isNew: true },
		{ path: '/app/opportunities/atlas', title: 'Atlas', why: 'Find the schools and businesses near you that pay athletes.' },
		{ path: '/app/recruiting/desk', title: 'Recruiting Desk', why: 'Offers, visits and your recruiting checklist in one place.' },
		{ path: '/app/opportunities/deals', title: 'Deals and tax set-aside', why: 'Log every deal, keep money aside for taxes and export the record.' },
	],
	parent: [
		{ path: TEAM_PATHS.contractCheck, title: 'Contract check', why: 'Read any deal your athlete gets before anyone signs.', isNew: true },
		{ path: '/app/passport/public', title: 'Approve the share link', why: 'Under 18, the share link only works once you approve it, and messages come to you.', isNew: true },
		{ path: '/app/learn/family-brief', title: 'Family brief', why: 'One page on what your athlete is doing and what to watch.' },
		{ path: '/app/learn/agent-check', title: 'Agent check', why: 'Check an agent or marketer before you talk money.' },
		{ path: '/app/learn/state-rules', title: 'State rules', why: 'What your state and school allow for NIL.' },
		{ path: '/app/opportunities/deals', title: 'Deals and tax set-aside', why: 'See the money coming in and what to keep for taxes.' },
	],
	coach: [
		{ path: TEAM_PATHS.prospects, title: 'Prospect board', why: 'Track athletes, stages and follow-ups, and export a CSV.', isNew: true },
		{ path: '/app/passport/public', title: 'Write a reference', why: 'Give your athletes a quote they can put on their portfolio.', isNew: true },
		{ path: TEAM_PATHS.contractCheck, title: 'Contract check', why: 'Help an athlete read a deal before they sign.', isNew: true },
		{ path: '/app/learn/state-rules', title: 'State rules', why: 'Keep your program inside the NIL rules.' },
		{ path: '/app/learn/nil-hub', title: 'NIL Hub', why: 'Plain answers to the questions athletes ask you.' },
	],
	recruiter: [
		{ path: TEAM_PATHS.prospects, title: 'Prospect board', why: 'Stages, ratings, notes and due follow-ups for every athlete you watch.', isNew: true },
		{ path: '/app/recruiting/search', title: 'Program search', why: 'See programs by level, region and fit.' },
		{ path: '/app/opportunities/atlas', title: 'Atlas', why: 'Map of schools and the businesses around them.' },
		{ path: '/app/learn/state-rules', title: 'State rules', why: 'Contact and NIL rules by state.' },
	],
	manager: [
		{ path: TEAM_PATHS.clients, title: 'Client board', why: 'Every athlete you advise, where each deal stands and who needs a call.', isNew: true },
		{ path: TEAM_PATHS.rateCard, title: 'Rate card', why: 'Price a deal from a client\'s real numbers.', isNew: true },
		{ path: TEAM_PATHS.contractCheck, title: 'Contract check', why: 'Flag exclusivity, forever rights and pay timing before the client signs.', isNew: true },
		{ path: '/app/learn/agent-check', title: 'Agent check', why: 'The registration and fee rules families check you against.' },
		{ path: '/app/opportunities/pipeline', title: 'Pipeline', why: 'Brands and deals in progress.' },
	],
	admin: [
		{ path: '/app/opportunities/deals', title: 'Deal log and compliance export', why: 'A CSV record of each deal for school disclosure.' },
		{ path: TEAM_PATHS.contractCheck, title: 'Contract check', why: 'Catch school logos, enrollment terms and pay-for-play signs.', isNew: true },
		{ path: '/app/learn/state-rules', title: 'State rules', why: 'What your state requires athletes to disclose.' },
		{ path: '/app/learn/guidelines', title: 'Guidelines', why: 'Share the basics with athletes and families.' },
		{ path: TEAM_PATHS.prospects, title: 'Roster board', why: 'Keep your roster, stages and follow-ups in one list.', isNew: true },
	],
}

const ROLE_KEY = 'nilroster.teamRole'

export function loadTeamRole(): TeamRole {
	const r = load<string>(ROLE_KEY, 'athlete')
	return (Object.keys(ROLE_LABEL) as TeamRole[]).includes(r as TeamRole) ? (r as TeamRole) : 'athlete'
}

/** One place for everyone in the athlete's corner: pick who you are, get your tools. */
export default function TeamHub({ onNavigate }: { onNavigate: (path: string) => void }) {
	const [role, setRole] = useState<TeamRole>(() => loadTeamRole())
	const pick = (r: TeamRole) => {
		setRole(r)
		save(ROLE_KEY, r)
	}
	return (
		<div className="space-y-5" data-testid="team-hub">
			<div className="card space-y-3 p-5">
				<div>
					<h2 className="headline text-xl">Who's using NIL Roster?</h2>
					<p className="text-sm text-slate-600">Pick your role and you get the tools that matter to you. You can switch any time.</p>
				</div>
				<div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Your role">
					{(Object.keys(ROLE_LABEL) as TeamRole[]).map(r => (
						<button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => pick(r)} className={`rounded-full px-4 py-2 text-sm font-medium ${role === r ? 'bg-[#13203B] text-white' : 'border border-slate-200 bg-white text-slate-800'}`}>
							{ROLE_LABEL[r]}
						</button>
					))}
				</div>
			</div>
			<ul className="grid gap-3 sm:grid-cols-2" data-testid={`team-tools-${role}`}>
				{ROLE_TOOLS[role].map(t => (
					<li key={t.title}>
						<button type="button" onClick={() => onNavigate(t.path)} className="card h-full w-full p-4 text-left transition hover:shadow-md">
							<div className="flex items-center gap-2">
								<span className="font-semibold text-slate-900">{t.title}</span>
								{t.isNew && <span className="rounded-full bg-[#B08D57] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">New</span>}
							</div>
							<p className="mt-1 text-sm text-slate-600">{t.why}</p>
						</button>
					</li>
				))}
			</ul>
		</div>
	)
}

export type TeamSubnavItem = { path: string; label: string }
export const TEAM_SUBNAV: TeamSubnavItem[] = [
	{ path: TEAM_PATHS.hub, label: 'Your tools' },
	{ path: TEAM_PATHS.rateCard, label: 'Rate card' },
	{ path: TEAM_PATHS.contractCheck, label: 'Contract check' },
	{ path: TEAM_PATHS.prospects, label: 'Prospects' },
	{ path: TEAM_PATHS.clients, label: 'Clients' },
]

export function TeamSubnav({ currentPath, onNavigate }: { currentPath: string; onNavigate: (path: string) => void }) {
	return (
		<nav className="flex flex-wrap gap-1.5" aria-label="Team tools" data-testid="team-subnav">
			{TEAM_SUBNAV.map(i => (
				<button key={i.path} type="button" aria-current={currentPath === i.path ? 'page' : undefined} onClick={() => onNavigate(i.path)} className={`rounded-full px-3 py-1.5 text-sm font-medium ${currentPath === i.path ? 'bg-[#13203B] text-white' : 'border border-slate-200 bg-white text-slate-700'}`}>
					{i.label}
				</button>
			))}
		</nav>
	)
}
