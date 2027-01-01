import { load, save } from '../utils/storage'

/** A coach's, recruiter's or manager's list of athletes they follow. Kept on this device. */
export const PROSPECT_KEY = 'nilroster.prospects'
export const MAX_PROSPECTS = 300

export type ProspectStage = 'watching' | 'contacted' | 'evaluating' | 'visit' | 'offer' | 'committed' | 'passed'

export const PROSPECT_STAGES: { id: ProspectStage; label: string }[] = [
	{ id: 'watching', label: 'Watching' },
	{ id: 'contacted', label: 'Contacted' },
	{ id: 'evaluating', label: 'Evaluating' },
	{ id: 'visit', label: 'Visit set' },
	{ id: 'offer', label: 'Offer or deal' },
	{ id: 'committed', label: 'Committed or signed' },
	{ id: 'passed', label: 'Passed' },
]

export type Prospect = {
	id: string
	name: string
	sport?: string
	position?: string
	gradYear?: number
	school?: string
	/** Their NIL Roster share link or other public page. */
	link?: string
	stage: ProspectStage
	/** 1 to 5, the viewer's own rating. */
	rating?: number
	notes?: string
	nextStep?: string
	nextDate?: string
	updatedAt: number
}

const STAGES = new Set(PROSPECT_STAGES.map(s => s.id))

function str(v: unknown, max: number): string | undefined {
	if (typeof v !== 'string') return undefined
	const t = v.trim().slice(0, max)
	return t || undefined
}

/** Only an https link is kept, so a saved link can't run code when opened. */
export function cleanLink(v: unknown): string | undefined {
	const s = str(v, 400)
	if (!s) return undefined
	try {
		const u = new URL(s)
		return u.protocol === 'https:' ? u.toString() : undefined
	} catch {
		return undefined
	}
}

export function cleanProspect(p: unknown): Prospect | null {
	if (!p || typeof p !== 'object') return null
	const r = p as Record<string, unknown>
	const name = str(r.name, 120)
	if (!name) return null
	const year = Number(r.gradYear)
	const rating = Number(r.rating)
	const date = str(r.nextDate, 10)
	return {
		id: str(r.id, 40) || `p_${Math.random().toString(36).slice(2, 10)}`,
		name,
		sport: str(r.sport, 60),
		position: str(r.position, 60),
		gradYear: Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : undefined,
		school: str(r.school, 120),
		link: cleanLink(r.link),
		stage: STAGES.has(r.stage as ProspectStage) ? (r.stage as ProspectStage) : 'watching',
		rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : undefined,
		notes: str(r.notes, 2000),
		nextStep: str(r.nextStep, 200),
		nextDate: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
		updatedAt: Number(r.updatedAt) || Date.now(),
	}
}

export function loadProspects(): Prospect[] {
	const raw = load<unknown[]>(PROSPECT_KEY, [])
	return (Array.isArray(raw) ? raw : []).map(cleanProspect).filter(Boolean).slice(0, MAX_PROSPECTS) as Prospect[]
}

export function saveProspects(list: Prospect[]): void {
	save(PROSPECT_KEY, list.slice(0, MAX_PROSPECTS))
}

/** Follow-ups that are due on or before the given day, soonest first. */
export function dueFollowUps(list: Prospect[], today: string): Prospect[] {
	return list
		.filter(p => p.nextDate && p.nextDate <= today && p.stage !== 'passed' && p.stage !== 'committed')
		.sort((a, b) => (a.nextDate! < b.nextDate! ? -1 : 1))
}

function csvCell(v: unknown): string {
	let s = v == null ? '' : String(v)
	// A cell that starts with = + - @ could run as a formula in a spreadsheet.
	if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
	return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function prospectsToCsv(list: Prospect[]): string {
	const head = ['Name', 'Sport', 'Position', 'Grad year', 'School', 'Stage', 'Rating', 'Next step', 'Next date', 'Link', 'Notes']
	const label = (s: ProspectStage) => PROSPECT_STAGES.find(x => x.id === s)?.label || s
	const rows = list.map(p => [p.name, p.sport, p.position, p.gradYear, p.school, label(p.stage), p.rating, p.nextStep, p.nextDate, p.link, p.notes].map(csvCell).join(','))
	return [head.join(','), ...rows].join('\n')
}
