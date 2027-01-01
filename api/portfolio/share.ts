import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getSharedPortfolio, sendContactRequest, type ShareStore } from '../_lib/portfolioShare.js'

export const config = { runtime: 'nodejs' }

/**
 * GET  /api/portfolio/share?slug=abc   the public copy of an athlete's portfolio page
 * POST /api/portfolio/share?slug=abc   a message from a coach, recruiter or brand
 *
 * Reads with the server key because share rows are private to their owner.
 * Returns only the cleaned page, with one-day links for cloud photos and videos.
 */

const hits = new Map<string, { windowStart: number; count: number }>()
function overLimit(key: string, max: number, windowMs: number): boolean {
	const now = Date.now()
	const e = hits.get(key)
	if (!e || now - e.windowStart > windowMs) {
		hits.set(key, { windowStart: now, count: 1 })
		if (hits.size > 5000) hits.clear()
		return false
	}
	e.count += 1
	return e.count > max
}

function ip(req: VercelRequest): string {
	return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || String(req.headers['x-real-ip'] || 'anon')
}

function storeFrom(db: SupabaseClient): ShareStore {
	return {
		async getShare(slug) {
			const { data } = await db.from('portfolio_shares').select('user_id, model, revoked_at, view_count').eq('slug', slug).maybeSingle()
			return data || null
		},
		async bumpViews(slug, next) {
			await db.from('portfolio_shares').update({ view_count: next }).eq('slug', slug)
		},
		async signPaths(paths, seconds) {
			const { data } = await db.storage.from('portfolio-media').createSignedUrls(paths, seconds)
			const out: Record<string, string> = {}
			for (const r of data || []) if (r.path && r.signedUrl) out[r.path] = r.signedUrl
			return out
		},
		async insertContact(row) {
			const { error } = await db.from('portfolio_contact_requests').insert(row)
			return !error
		},
	}
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
	res.setHeader('X-Content-Type-Options', 'nosniff')
	res.setHeader('X-Robots-Tag', 'noindex')
	res.setHeader('Cache-Control', 'no-store')
	const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
	const key = process.env.SUPABASE_SERVICE_ROLE_KEY
	if (!url || !key) return res.status(503).json({ ok: false, code: 'not_configured' })
	const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
	const slug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug

	try {
		if (req.method === 'GET') {
			if (overLimit(`g:${ip(req)}`, 60, 60_000)) return res.status(429).json({ ok: false, code: 'rate_limited' })
			const r = await getSharedPortfolio(storeFrom(db), slug)
			return res.status(r.status).json(r.body)
		}
		if (req.method === 'POST') {
			if (overLimit(`p:${ip(req)}`, 5, 60 * 60_000)) {
				return res.status(429).json({ ok: false, code: 'rate_limited', message: 'Too many messages from here. Try again in an hour.' })
			}
			const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body
			const r = await sendContactRequest(storeFrom(db), slug, body)
			return res.status(r.status).json(r.body)
		}
		return res.status(405).json({ ok: false, code: 'method_not_allowed' })
	} catch {
		return res.status(500).json({ ok: false, code: 'server_error' })
	}
}
