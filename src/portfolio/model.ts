import type { AthleteProfile } from '../types'
import { getMinorSafeVisibility, getPublicAvailabilityLabels } from '../lib/publicProfilePrivacy'
import { safeHref } from '../atlas/links'
import { designTokens, hexColor, type DesignId, type DesignTokens } from './designs'
import { cleanPosts, isDeviceVideo, parseVideoLink, type VideoLink } from './media'
import { cloudPathOf } from './cloudPath'

export type PortfolioStat = {
	label: string
	value: string
	/** Number to count up to, when the value starts with one. */
	count?: number
	suffix?: string
	prefix?: string
	/** Who checked the number, such as a coach, Vanta or a timing company. */
	verifiedBy?: string
}

/** One photo or video on the page. Videos kept only on the athlete's device show on their own preview. */
export type PortfolioMediaPost = {
	id: string
	kind: 'photo' | 'video'
	image?: string
	video?: VideoLink
	deviceSrc?: string
	/** A video file saved to cloud storage, played on the page. */
	fileUrl?: string
	/** Where the file sits in cloud storage. Kept on a shared copy so the server can sign a fresh link. */
	cloudPath?: string
	caption?: string
}

export type PortfolioRef = { role: string; organization?: string; name?: string; quote: string }

/** A line of proof, with where it came from. */
export type PortfolioProof = { label: string; value: string; source: string }
export type PortfolioSocial = { platform: string; handle: string; url?: string }
export type PortfolioFilm = { label: string; url: string; platform: string }

/** Only what may appear on an athlete's public portfolio page. */
export type PortfolioModel = {
	name: string
	initials: string
	sportsLine: string
	schoolLine: string
	location?: string
	socials: PortfolioSocial[]
	heroImage?: string
	gallery: string[]
	logos: string[]
	/** The athlete's main brand color as they chose it. */
	accent: string
	accentSoft: string
	design: DesignId
	tokens: DesignTokens
	posts: PortfolioMediaPost[]
	proof: PortfolioProof[]
	stats: PortfolioStat[]
	film: PortfolioFilm[]
	focus?: string
	milestones: string[]
	goals: string[]
	interests: string[]
	traits: string[]
	personality?: string
	academics?: { school?: string; interests: string[] }
	availability: string[]
	nilPolicyUrl?: string
	collective?: string
	samplePosts: string[]
	deckUrl?: string
	references: PortfolioRef[]
	minorsMode: boolean
}

export type PortfolioModelOptions = {
	minorsMode: boolean
	/** The athlete's own preview, which may show videos kept on their device. */
	owner?: boolean
	/** The made-up demo athlete. */
	sample?: boolean
	/** Signed links for files in cloud storage, by storage path. */
	mediaUrls?: Record<string, string>
	/** Keep cloud files that have no link yet, for a shared copy the server signs later. */
	keepCloudPaths?: boolean
}

const DEFAULT_ACCENT = '#B08D57'

function clean(s: unknown, max = 200): string | undefined {
	if (typeof s !== 'string') return undefined
	const t = s.replace(/\s+/g, ' ').trim()
	return t ? t.slice(0, max) : undefined
}

function list(a: unknown, n: number, max = 120): string[] {
	return Array.isArray(a) ? (a.map(x => clean(x, max)).filter(Boolean) as string[]).slice(0, n) : []
}

/** Pictures may be web links or pictures the athlete uploaded. */
export function safeImage(src: unknown): string | undefined {
	if (typeof src !== 'string') return undefined
	const s = src.trim()
	if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[a-z0-9+/=\s]+$/i.test(s)) return s
	const href = safeHref(s)
	return href && /^https:/i.test(href) ? href : undefined
}

export function parseStatValue(value: string): Pick<PortfolioStat, 'count' | 'prefix' | 'suffix'> {
	const m = value.match(/^([^\d-]{0,2})(-?\d+(?:\.\d+)?)(.{0,12})$/)
	if (!m) return {}
	const n = Number(m[2])
	return Number.isFinite(n) ? { prefix: m[1] || undefined, count: n, suffix: m[3] || undefined } : {}
}

function initialsOf(name: string): string {
	return (
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map(w => w[0]!.toUpperCase())
			.join('') || '·'
	)
}

function buildPosts(a: AthleteProfile, opts: PortfolioModelOptions): PortfolioMediaPost[] {
	const owner = Boolean(opts.owner)
	const sample = Boolean(opts.sample)
	const out: PortfolioMediaPost[] = []
	for (const p of cleanPosts(a.portfolio?.posts)) {
		const caption = clean(p.caption, 280)
		const cloudPath = cloudPathOf(p.src)
		if (cloudPath) {
			const signed = safeImage(opts.mediaUrls?.[cloudPath])
			if (!signed && !opts.keepCloudPaths) continue
			if (p.kind === 'photo') out.push({ id: p.id, kind: 'photo', image: signed, cloudPath, caption })
			else out.push({ id: p.id, kind: 'video', fileUrl: signed, cloudPath, caption })
			continue
		}
		if (p.kind === 'photo') {
			// Drawn placeholder pictures are allowed only for the made-up demo athlete.
			const image = safeImage(p.src) || (sample && /^data:image\/svg\+xml;base64,[a-z0-9+/=]+$/i.test(p.src) ? p.src : undefined)
			if (image) out.push({ id: p.id, kind: 'photo', image, caption })
		} else if (isDeviceVideo(p.src)) {
			if (owner) out.push({ id: p.id, kind: 'video', deviceSrc: p.src, caption })
		} else {
			const video = parseVideoLink(p.src)
			if (video) out.push({ id: p.id, kind: 'video', video, caption })
		}
	}
	return out
}

/** References never show a person's name in minors' mode, or without their OK. */
function buildReferences(a: AthleteProfile, minorsMode: boolean): PortfolioRef[] {
	const out: PortfolioRef[] = []
	for (const r of a.portfolio?.references || []) {
		const role = clean(r?.role, 60)
		const quote = clean(r?.quote, 400)
		if (!role || !quote) continue
		out.push({ role, quote, organization: clean(r.organization, 80), name: !minorsMode && r.namePublic ? clean(r.name, 80) : undefined })
		if (out.length >= 4) break
	}
	return out
}

function buildProof(a: AthleteProfile): PortfolioProof[] {
	const out: PortfolioProof[] = []
	for (const m of a.sportMetrics || []) {
		const by = clean(m.verifiedBy, 40)
		const label = clean(m.metricName, 40)
		const value = clean(m.value, 24)
		if (by && label && value) out.push({ label, value, source: `Verified by ${by}` })
	}
	const entries = a.trainingLog?.entries || []
	if (entries.length) {
		const minutes = entries.reduce((t, e) => t + (typeof e.durationMinutes === 'number' && e.durationMinutes > 0 ? e.durationMinutes : 0), 0)
		out.push({ label: 'Training sessions logged', value: String(entries.length), source: 'NIL Roster training log' })
		if (minutes > 0) out.push({ label: 'Hours trained', value: String(Math.round(minutes / 60)), source: 'NIL Roster training log' })
	}
	return out.slice(0, 6)
}

export function buildPortfolioModel(a: AthleteProfile, opts: PortfolioModelOptions): PortfolioModel {
	const shown = getMinorSafeVisibility(opts.minorsMode)
	const name = clean(a.name, 80) || 'Athlete'
	const brand = (a.mediaKit?.brandColors || []).map(hexColor).filter(Boolean) as string[]
	const accent = hexColor(a.portfolio?.primary) || brand[0] || DEFAULT_ACCENT
	const tokens = designTokens(a.portfolio?.design, accent, hexColor(a.portfolio?.secondary) || brand[1])
	const p = a.physicalAttributes
	const stats: PortfolioStat[] = []
	if (p?.heightInches && p.heightInches > 0) stats.push({ label: 'Height', value: `${Math.floor(p.heightInches / 12)}'${p.heightInches % 12}"` })
	if (p?.weightLbs && p.weightLbs > 0) stats.push({ label: 'Weight', value: `${p.weightLbs} lbs`, count: p.weightLbs, suffix: ' lbs' })
	for (const m of (a.sportMetrics || []).slice(0, 6)) {
		const label = clean(m.metricName, 40)
		const value = clean(m.value, 24)
		if (label && value) stats.push({ label, value, ...parseStatValue(value), verifiedBy: clean(m.verifiedBy, 40) })
	}
	if (typeof a.social?.followers === 'number' && a.social.followers > 0) stats.push({ label: 'Followers', value: a.social.followers.toLocaleString('en-US'), count: a.social.followers })

	const schoolLevel = clean(a.schoolLevel, 40)
	return {
		name,
		initials: initialsOf(name),
		sportsLine: (a.sports || []).map(s => `${s.sportName}${s.positions?.length ? ` · ${s.positions.join(' / ')}` : ''}`).join('  ·  '),
		schoolLine: [clean(a.school, 80), schoolLevel].filter(Boolean).join(' · '),
		location: shown.showLocation ? clean(a.location, 80) : undefined,
		socials: (a.socialHandles || [])
			.map(s => ({ platform: clean(s.platform, 30) || 'Social', handle: clean(s.handle, 60) || '', url: shown.showSocialLinks ? safeHref(s.url) : undefined }))
			.filter(s => s.handle)
			.slice(0, 6),
		heroImage: safeImage(a.mediaKit?.heroImages?.[0]),
		gallery: (a.mediaKit?.heroImages || []).slice(1).map(safeImage).filter(Boolean).slice(0, 6) as string[],
		logos: (a.mediaKit?.logos || []).map(safeImage).filter(Boolean).slice(0, 8) as string[],
		accent,
		accentSoft: tokens.accentSoft,
		design: tokens.design,
		tokens,
		posts: buildPosts(a, opts),
		proof: buildProof(a),
		stats: stats.slice(0, 8),
		film: (a.gameFilm || [])
			.map(g => ({ label: clean(g.label, 60) || g.platform, url: safeHref(g.url) || '', platform: g.platform }))
			.filter(g => g.url)
			.slice(0, 6),
		focus: clean(a.performanceStory?.currentFocus, 240),
		milestones: list(a.performanceStory?.keyMilestones, 6, 160),
		goals: list(a.performanceStory?.futureGoals, 4, 120),
		interests: list(a.monetizationInterests, 10, 60),
		traits: [...list(a.values, 6, 40), ...list(a.contentStyles, 6, 40)].slice(0, 10),
		personality: clean(a.personality, 160),
		academics:
			a.academicProfile && (a.academicProfile.schoolName || (a.academicProfile.academicInterests || []).length)
				? { school: clean(a.academicProfile.schoolName, 80), interests: list(a.academicProfile.academicInterests, 5, 60) }
				: undefined,
		availability: getPublicAvailabilityLabels(a).slice(0, 4),
		nilPolicyUrl: safeHref(a.nil?.schoolNILPolicyUrl),
		collective: clean(a.nil?.associatedCollective?.name, 80),
		samplePosts: list(a.mediaKit?.samplePosts, 4, 200),
		deckUrl: safeHref(a.mediaKit?.externalDeckUrl),
		references: buildReferences(a, opts.minorsMode),
		minorsMode: opts.minorsMode,
	}
}
