import type { AtlasSocial, AtlasSocialPlatform } from './types'

/** Keeps a link only if it is an http(s) web address. */
export function safeHref(raw: string | undefined | null): string | undefined {
	if (!raw) return undefined
	let s = String(raw).trim()
	if (!s) return undefined
	if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s}`
	try {
		const u = new URL(s)
		if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined
		if (u.username || u.password) return undefined
		if (!u.hostname.includes('.')) return undefined
		return u.toString()
	} catch {
		return undefined
	}
}

export function displayDomain(url: string | undefined): string | undefined {
	const href = safeHref(url)
	if (!href) return undefined
	return new URL(href).hostname.replace(/^www\./, '')
}

const HOSTS: Array<[RegExp, AtlasSocialPlatform]> = [
	[/(^|\.)instagram\.com$/, 'instagram'],
	[/(^|\.)tiktok\.com$/, 'tiktok'],
	[/(^|\.)(twitter|x)\.com$/, 'x'],
	[/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'youtube'],
	[/(^|\.)facebook\.com$/, 'facebook'],
	[/(^|\.)linkedin\.com$/, 'linkedin'],
	[/(^|\.)threads\.(net|com)$/, 'threads'],
]

export const PLATFORM_LABEL: Record<AtlasSocialPlatform, string> = {
	instagram: 'Instagram',
	tiktok: 'TikTok',
	x: 'X',
	youtube: 'YouTube',
	facebook: 'Facebook',
	linkedin: 'LinkedIn',
	threads: 'Threads',
	other: 'Link',
}

/** Two-letter mark shown on a social chip (no icon font or logo files needed). */
export const PLATFORM_MARK: Record<AtlasSocialPlatform, string> = {
	instagram: 'IG',
	tiktok: 'TT',
	x: 'X',
	youtube: 'YT',
	facebook: 'FB',
	linkedin: 'in',
	threads: '@',
	other: '↗',
}

/** Reads a social link or an @handle into a platform and handle. */
export function parseSocial(raw: string, platformHint?: string): AtlasSocial | undefined {
	const s = String(raw || '').trim()
	if (!s) return undefined
	const hint = (platformHint || '').toLowerCase()
	const hintedPlatform = (Object.keys(PLATFORM_LABEL) as AtlasSocialPlatform[]).find(
		p => hint === p || hint === PLATFORM_LABEL[p].toLowerCase() || (p === 'x' && hint === 'twitter'),
	)
	const href = /^@/.test(s) ? undefined : safeHref(s)
	if (href) {
		const u = new URL(href)
		const hit = HOSTS.find(([re]) => re.test(u.hostname.toLowerCase()))
		const seg = u.pathname.split('/').filter(Boolean)
		const handle = seg[0] ? (seg[0].startsWith('@') ? seg[0] : hit && ['instagram', 'tiktok', 'x', 'threads'].includes(hit[1]) ? `@${seg[0]}` : seg[seg.length - 1]) : undefined
		return { platform: hit ? hit[1] : hintedPlatform || 'other', url: href, handle }
	}
	const handle = s.startsWith('@') ? s : `@${s}`
	const platform = hintedPlatform || 'other'
	const base: Partial<Record<AtlasSocialPlatform, string>> = {
		instagram: 'https://www.instagram.com/',
		tiktok: 'https://www.tiktok.com/@',
		x: 'https://x.com/',
		threads: 'https://www.threads.net/@',
		youtube: 'https://www.youtube.com/@',
	}
	const bare = handle.replace(/^@/, '')
	const url = base[platform] && /^[\w.]{1,40}$/.test(bare) ? `${base[platform]}${bare}` : undefined
	return { platform, url, handle }
}

/** Joins two social lists, keeping the first entry for each platform. */
export function mergeSocials(...lists: Array<AtlasSocial[] | undefined>): AtlasSocial[] {
	const out: AtlasSocial[] = []
	const seen = new Set<string>()
	for (const list of lists) {
		for (const s of list || []) {
			const key = s.platform === 'other' ? `other:${s.url || s.handle}` : s.platform
			if (seen.has(key)) continue
			seen.add(key)
			out.push(s)
		}
	}
	return out
}
