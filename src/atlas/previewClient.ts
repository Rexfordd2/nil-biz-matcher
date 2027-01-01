import type { AtlasPreview, AtlasPreviewPost, AtlasSocial } from './types'
import { safeHref } from './links'
import { safeColor } from './visuals'

const SESSION_KEY = 'nilroster.atlas.preview.v1'
const MAX_CONCURRENT = 3

type Entry = { at: number; value: AtlasPreview | null; error?: string }

const memory = new Map<string, Entry>()
const inflight = new Map<string, Promise<AtlasPreview | null>>()
let active = 0
const queue: Array<() => void> = []

function loadSession(): Record<string, Entry> {
	try {
		return JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}') as Record<string, Entry>
	} catch {
		return {}
	}
}

function saveSession(key: string, entry: Entry) {
	try {
		const all = loadSession()
		all[key] = entry
		const keys = Object.keys(all)
		if (keys.length > 60) for (const k of keys.slice(0, keys.length - 60)) delete all[k]
		sessionStorage.setItem(SESSION_KEY, JSON.stringify(all))
	} catch {
		/* ignore */
	}
}

function str(v: unknown, max = 400): string | undefined {
	return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined
}

/** Rebuilds the server answer, keeping only safe links and plain text. */
export function sanitizePreview(raw: unknown): AtlasPreview | null {
	if (!raw || typeof raw !== 'object') return null
	const r = raw as Record<string, unknown>
	if (r.ok !== true) return null
	const finalUrl = safeHref(str(r.finalUrl, 2048) || str(r.url, 2048))
	if (!finalUrl) return null
	const socials: AtlasSocial[] = Array.isArray(r.socials)
		? (r.socials as Array<Record<string, unknown>>)
				.map(s => ({ platform: str(s.platform, 20) as AtlasSocial['platform'], url: safeHref(str(s.url, 500)), handle: str(s.handle, 80) }))
				.filter(s => s.platform && s.url)
				.slice(0, 8)
		: []
	const posts: AtlasPreviewPost[] = Array.isArray(r.posts)
		? (r.posts as Array<Record<string, unknown>>)
				.map(p => ({ title: str(p.title, 240) || '', url: safeHref(str(p.url, 1000)) || '', date: str(p.date, 40), image: safeHref(str(p.image, 1000)) }))
				.filter(p => p.title && p.url)
				.slice(0, 6)
		: []
	return {
		finalUrl,
		siteName: str(r.siteName, 120),
		title: str(r.title, 200),
		description: str(r.description, 500),
		image: safeHref(str(r.image, 1000)),
		icon: safeHref(str(r.icon, 1000)),
		themeColor: safeColor(str(r.themeColor, 10)),
		socials,
		posts,
		feedUrl: safeHref(str(r.feedUrl, 1000)),
		embeddable: r.embeddable === true,
	}
}

function runLimited<T>(task: () => Promise<T>): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		const start = () => {
			active++
			task()
				.then(resolve, reject)
				.finally(() => {
					active--
					queue.shift()?.()
				})
		}
		if (active < MAX_CONCURRENT) start()
		else queue.push(start)
	})
}

const TTL_MS = 30 * 60 * 1000

export function peekPreview(url: string): AtlasPreview | null | undefined {
	const key = safeHref(url)
	if (!key) return null
	const m = memory.get(key)
	if (m && Date.now() - m.at < TTL_MS) return m.value
	const s = loadSession()[key]
	if (s && Date.now() - s.at < TTL_MS) {
		memory.set(key, s)
		return s.value
	}
	return undefined
}

/** Reads a website's public preview through NIL Roster's own server. */
export function fetchPreview(url: string): Promise<AtlasPreview | null> {
	const key = safeHref(url)
	if (!key) return Promise.resolve(null)
	const cached = peekPreview(key)
	if (cached !== undefined) return Promise.resolve(cached)
	const existing = inflight.get(key)
	if (existing) return existing
	const p = runLimited(async () => {
		const ctrl = new AbortController()
		const timer = setTimeout(() => ctrl.abort(), 12000)
		try {
			const res = await fetch(`/api/media/preview?url=${encodeURIComponent(key)}`, { signal: ctrl.signal })
			const body = await res.json().catch(() => null)
			const value = res.ok ? sanitizePreview(body) : null
			const entry: Entry = { at: Date.now(), value }
			memory.set(key, entry)
			saveSession(key, entry)
			return value
		} catch {
			return null
		} finally {
			clearTimeout(timer)
		}
	}).finally(() => inflight.delete(key))
	inflight.set(key, p)
	return p
}
