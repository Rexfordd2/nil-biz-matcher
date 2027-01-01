import { isShareSlug, validateContactRequest } from '../../src/portfolio/contactRequest.js'
import { cloudPathOf, cloudSrc, pathBelongsTo } from '../../src/portfolio/cloudPath.js'

/** What the route needs from the database, so it can be tested without one. */
export type ShareStore = {
	getShare(slug: string): Promise<{ user_id: string; model: unknown; revoked_at: string | null; view_count: number } | null>
	bumpViews(slug: string, next: number): Promise<void>
	signPaths(paths: string[], seconds: number): Promise<Record<string, string>>
	insertContact(row: Record<string, unknown>): Promise<boolean>
}

export type RouteResult = { status: number; body: Record<string, unknown> }

/** Signed links on a shared page last one day; the page gets fresh ones on each visit. */
export const SHARED_MEDIA_SECONDS = 24 * 60 * 60

/** Cloud files a stored page points to, limited to the owner's own folder. */
export function ownedCloudPaths(model: unknown, userId: string): string[] {
	const posts = model && typeof model === 'object' && Array.isArray((model as { posts?: unknown }).posts) ? ((model as { posts: unknown[] }).posts) : []
	const out: string[] = []
	for (const p of posts.slice(0, 24)) {
		const raw = p && typeof p === 'object' ? (p as { cloudPath?: unknown }).cloudPath : undefined
		const path = typeof raw === 'string' ? cloudPathOf(cloudSrc(raw)) : undefined
		if (path && pathBelongsTo(path, userId) && !out.includes(path)) out.push(path)
	}
	return out
}

/**
 * Returns the stored page and one-day links for its cloud files. The browser rebuilds the
 * page from the copy with the same checks it uses everywhere, so nothing stored is trusted.
 */
export async function getSharedPortfolio(store: ShareStore, slugIn: unknown): Promise<RouteResult> {
	if (!isShareSlug(slugIn)) return { status: 404, body: { ok: false, code: 'not_found' } }
	const row = await store.getShare(slugIn)
	if (!row || row.revoked_at || !row.model || typeof row.model !== 'object') return { status: 404, body: { ok: false, code: 'not_found' } }
	const paths = ownedCloudPaths(row.model, row.user_id)
	const mediaUrls = paths.length ? await store.signPaths(paths, SHARED_MEDIA_SECONDS) : {}
	void store.bumpViews(slugIn, (row.view_count || 0) + 1).catch(() => undefined)
	return { status: 200, body: { ok: true, model: row.model, mediaUrls } }
}

export async function sendContactRequest(store: ShareStore, slugIn: unknown, body: unknown): Promise<RouteResult> {
	if (!isShareSlug(slugIn)) return { status: 404, body: { ok: false, code: 'not_found' } }
	const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
	// Bots fill the hidden field; people never see it.
	if (typeof b.website === 'string' && b.website.trim()) return { status: 200, body: { ok: true } }
	const v = validateContactRequest(b)
	if (!v.ok) return { status: 400, body: { ok: false, code: 'invalid', message: v.error } }
	const row = await store.getShare(slugIn)
	if (!row || row.revoked_at) return { status: 404, body: { ok: false, code: 'not_found' } }
	const ok = await store.insertContact({
		user_id: row.user_id,
		slug: slugIn,
		sender_name: v.value.senderName,
		sender_role: v.value.senderRole,
		organization: v.value.organization || null,
		sender_email: v.value.senderEmail,
		message: v.value.message,
	})
	return ok ? { status: 200, body: { ok: true } } : { status: 502, body: { ok: false, code: 'save_failed', message: "Your message couldn't be sent. Try again in a minute." } }
}
