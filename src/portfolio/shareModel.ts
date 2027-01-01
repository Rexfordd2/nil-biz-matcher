import { safeHref } from '../atlas/links'
import { designTokens, hexColor } from './designs'
import { parseVideoLink } from './media'
import { safeImage, type PortfolioMediaPost, type PortfolioModel, type PortfolioRef } from './model'
import { cloudPathOf, cloudSrc } from './cloudPath'
import { isShareSlug } from './contactRequest'

/** Largest shared page we accept, so the public page loads on a phone and fits the server limit. */
export const MAX_SHARED_MODEL_BYTES = 3_000_000

const SLUG_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

/** A random 12-character link name. About 70 bits, so links can't be guessed. */
export function newShareSlug(random: (n: number) => Uint8Array = n => crypto.getRandomValues(new Uint8Array(n))): string {
	const bytes = random(12)
	let out = ''
	for (let i = 0; i < 12; i++) out += SLUG_CHARS[bytes[i]! % SLUG_CHARS.length]
	return out
}

export function shareUrl(slug: string, origin = typeof window !== 'undefined' ? window.location.origin : 'https://athlete-ledger.vercel.app'): string {
	return `${origin}/p/${slug}`
}

export function modelBytes(model: unknown): number {
	return new TextEncoder().encode(JSON.stringify(model)).length
}

function str(v: unknown, max: number): string | undefined {
	if (typeof v !== 'string') return undefined
	const t = v.replace(/\s+/g, ' ').trim()
	return t ? t.slice(0, max) : undefined
}

function strList(v: unknown, n: number, max: number): string[] {
	return Array.isArray(v) ? (v.map(x => str(x, max)).filter(Boolean) as string[]).slice(0, n) : []
}

function https(v: unknown): string | undefined {
	const h = typeof v === 'string' ? safeHref(v) : undefined
	return h && /^https:/i.test(h) ? h : undefined
}

function sanitizePost(raw: any): PortfolioMediaPost | undefined {
	if (!raw || typeof raw !== 'object') return undefined
	const id = str(raw.id, 40) || 'post'
	const caption = str(raw.caption, 280)
	const cloudPath = typeof raw.cloudPath === 'string' ? cloudPathOf(cloudSrc(raw.cloudPath)) : undefined
	if (raw.kind === 'photo') {
		const image = safeImage(raw.image)
		return image || cloudPath ? { id, kind: 'photo', image, cloudPath, caption } : undefined
	}
	if (raw.kind === 'video') {
		const fileUrl = https(raw.fileUrl)
		if (fileUrl || cloudPath) return { id, kind: 'video', fileUrl, cloudPath, caption }
		const video = typeof raw.video?.url === 'string' ? parseVideoLink(raw.video.url) : undefined
		return video ? { id, kind: 'video', video, caption } : undefined
	}
	return undefined
}

/**
 * Rebuilds a shared page from stored data, keeping only known fields with safe values.
 * Runs on the public page, so a tampered copy can't add scripts, odd links or extra fields.
 * Device-only videos never survive. Colors and fonts come from the design, not the copy.
 */
export function sanitizeSharedModel(raw: unknown): PortfolioModel | null {
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
	const r = raw as Record<string, any>
	const name = str(r.name, 80)
	if (!name) return null
	const minorsMode = r.minorsMode === true
	const tokens = designTokens(r.design, hexColor(r.accent), hexColor(r.tokens?.secondary))
	const posts = (Array.isArray(r.posts) ? r.posts : []).map(sanitizePost).filter(Boolean).slice(0, 24) as PortfolioMediaPost[]
	const references: PortfolioRef[] = (Array.isArray(r.references) ? r.references : [])
		.map((x: any) => {
			const role = str(x?.role, 60)
			const quote = str(x?.quote, 400)
			return role && quote ? { role, quote, organization: str(x.organization, 80), name: minorsMode ? undefined : str(x.name, 80) } : null
		})
		.filter(Boolean)
		.slice(0, 4) as PortfolioRef[]
	return {
		name,
		initials: (str(r.initials, 3) || name.slice(0, 1)).toUpperCase(),
		sportsLine: str(r.sportsLine, 200) || '',
		schoolLine: str(r.schoolLine, 200) || '',
		location: minorsMode ? undefined : str(r.location, 80),
		socials: (Array.isArray(r.socials) ? r.socials : [])
			.map((s: any) => ({ platform: str(s?.platform, 30) || 'Social', handle: str(s?.handle, 60) || '', url: minorsMode ? undefined : https(s?.url) }))
			.filter((s: { handle: string }) => s.handle)
			.slice(0, 6),
		heroImage: safeImage(r.heroImage),
		gallery: (Array.isArray(r.gallery) ? r.gallery : []).map(safeImage).filter(Boolean).slice(0, 6) as string[],
		logos: (Array.isArray(r.logos) ? r.logos : []).map(safeImage).filter(Boolean).slice(0, 8) as string[],
		accent: tokens.primary,
		accentSoft: tokens.accentSoft,
		design: tokens.design,
		tokens,
		posts,
		proof: (Array.isArray(r.proof) ? r.proof : [])
			.map((p: any) => ({ label: str(p?.label, 60) || '', value: str(p?.value, 24) || '', source: str(p?.source, 80) || '' }))
			.filter((p: { label: string; value: string }) => p.label && p.value)
			.slice(0, 6),
		stats: (Array.isArray(r.stats) ? r.stats : [])
			.map((s: any) => ({
				label: str(s?.label, 40) || '',
				value: str(s?.value, 24) || '',
				count: typeof s?.count === 'number' && Number.isFinite(s.count) ? s.count : undefined,
				prefix: str(s?.prefix, 2),
				suffix: str(s?.suffix, 12),
				verifiedBy: str(s?.verifiedBy, 40),
			}))
			.filter((s: { label: string; value: string }) => s.label && s.value)
			.slice(0, 8),
		film: (Array.isArray(r.film) ? r.film : [])
			.map((f: any) => ({ label: str(f?.label, 60) || 'Film', url: https(f?.url) || '', platform: str(f?.platform, 30) || 'Video' }))
			.filter((f: { url: string }) => f.url)
			.slice(0, 6),
		focus: str(r.focus, 240),
		milestones: strList(r.milestones, 6, 160),
		goals: strList(r.goals, 4, 120),
		interests: strList(r.interests, 10, 60),
		traits: strList(r.traits, 10, 40),
		personality: str(r.personality, 160),
		academics: r.academics && typeof r.academics === 'object' ? { school: str(r.academics.school, 80), interests: strList(r.academics.interests, 5, 60) } : undefined,
		availability: strList(r.availability, 4, 60),
		nilPolicyUrl: https(r.nilPolicyUrl),
		collective: str(r.collective, 80),
		samplePosts: strList(r.samplePosts, 4, 200),
		deckUrl: https(r.deckUrl),
		references,
		minorsMode,
	}
}

/** Storage paths a shared page needs signed links for. */
export function cloudPathsIn(model: PortfolioModel): string[] {
	return model.posts.map(p => p.cloudPath).filter(Boolean) as string[]
}

/** Puts signed links on cloud posts and drops any cloud post that has none. */
export function withSignedMedia(model: PortfolioModel, urls: Record<string, string>): PortfolioModel {
	const posts: PortfolioMediaPost[] = []
	for (const p of model.posts) {
		if (!p.cloudPath) {
			posts.push(p)
			continue
		}
		const url = https(urls[p.cloudPath])
		if (!url) continue
		posts.push(p.kind === 'photo' ? { ...p, image: url } : { ...p, fileUrl: url })
	}
	return { ...model, posts }
}

export { CONTACT_ROLES, contactRoleLabel, isShareSlug, validateContactRequest, type ContactRequestInput, type ContactRole } from './contactRequest'
