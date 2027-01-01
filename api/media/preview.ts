import type { VercelRequest, VercelResponse } from '@vercel/node'
import { buildLinkPreview, PreviewError, type LinkPreview } from '../_lib/linkPreview.js'

export const config = { runtime: 'nodejs' }

/**
 * GET /api/media/preview?url=https://example.com
 *
 * Reads one public web page and returns its share image, summary, icon, social
 * profiles and recent posts for the Atlas viewer. Results are cached at the
 * edge for six hours, so repeat views don't hit the site again.
 */

const memo = new Map<string, { at: number; value: LinkPreview }>()
const MEMO_MS = 30 * 60 * 1000
const MEMO_MAX = 300

const hits = new Map<string, { windowStart: number; count: number }>()
const RATE_WINDOW_MS = 60_000
const RATE_MAX = 40

function clientKey(req: VercelRequest): string {
	const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
	return fwd || String(req.headers['x-real-ip'] || 'anon')
}

function overLimit(key: string): boolean {
	const now = Date.now()
	const entry = hits.get(key)
	if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
		hits.set(key, { windowStart: now, count: 1 })
		if (hits.size > 5000) hits.clear()
		return false
	}
	entry.count += 1
	return entry.count > RATE_MAX
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
	res.setHeader('X-Content-Type-Options', 'nosniff')
	if (req.method !== 'GET') {
		res.setHeader('Cache-Control', 'no-store')
		return res.status(405).json({ ok: false, code: 'method_not_allowed' })
	}
	if (overLimit(clientKey(req))) {
		res.setHeader('Cache-Control', 'no-store')
		return res.status(429).json({ ok: false, code: 'rate_limited', message: 'Too many previews at once. Try again in a minute.' })
	}

	const raw = Array.isArray(req.query.url) ? req.query.url[0] : req.query.url
	const key = String(raw || '').trim()
	const cached = key ? memo.get(key) : undefined
	if (cached && Date.now() - cached.at < MEMO_MS) {
		res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400')
		return res.status(200).json(cached.value)
	}

	try {
		const value = await buildLinkPreview(raw)
		if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value as string)
		memo.set(key, { at: Date.now(), value })
		res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400')
		return res.status(200).json(value)
	} catch (err) {
		const e = err instanceof PreviewError ? err : new PreviewError('preview_failed', 'The preview couldn’t be made.', 502)
		// Short edge cache for failures so a broken site isn't fetched on every view.
		res.setHeader('Cache-Control', e.status >= 500 ? 'public, s-maxage=300' : 'no-store')
		return res.status(e.status).json({ ok: false, code: e.code, message: e.message })
	}
}
