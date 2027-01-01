import type { AthleteProfile } from '../types'
import { getMinorSafeVisibility, getPublicAvailabilityLabels } from '../lib/publicProfilePrivacy'
import { safeHref } from '../atlas/links'

export type PortfolioStat = { label: string; value: string; /** Number to count up to, when the value starts with one. */ count?: number; suffix?: string; prefix?: string }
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
	accent: string
	accentSoft: string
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
	minorsMode: boolean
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

function hexColor(c: unknown): string | undefined {
	const s = typeof c === 'string' ? c.trim() : ''
	if (/^#[0-9a-f]{6}$/i.test(s)) return s
	if (/^#[0-9a-f]{3}$/i.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`
	return undefined
}

function withAlpha(hex: string, a: number): string {
	const n = parseInt(hex.slice(1), 16)
	return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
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

export function buildPortfolioModel(a: AthleteProfile, opts: { minorsMode: boolean }): PortfolioModel {
	const shown = getMinorSafeVisibility(opts.minorsMode)
	const name = clean(a.name, 80) || 'Athlete'
	const accent = hexColor(a.mediaKit?.brandColors?.find(c => hexColor(c))) || DEFAULT_ACCENT
	const p = a.physicalAttributes
	const stats: PortfolioStat[] = []
	if (p?.heightInches && p.heightInches > 0) stats.push({ label: 'Height', value: `${Math.floor(p.heightInches / 12)}'${p.heightInches % 12}"` })
	if (p?.weightLbs && p.weightLbs > 0) stats.push({ label: 'Weight', value: `${p.weightLbs} lbs`, count: p.weightLbs, suffix: ' lbs' })
	for (const m of (a.sportMetrics || []).slice(0, 6)) {
		const label = clean(m.metricName, 40)
		const value = clean(m.value, 24)
		if (label && value) stats.push({ label, value, ...parseStatValue(value) })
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
		accentSoft: withAlpha(accent, 0.18),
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
		minorsMode: opts.minorsMode,
	}
}
