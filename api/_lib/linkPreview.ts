/**
 * Link preview for the Atlas viewer: reads a public web page once and returns
 * the imagery and links an athlete needs to size up a business or school
 * (share image, title, summary, icon, social profiles, recent posts from the
 * site's own news feed, and whether the site allows being shown in a frame).
 *
 * Safety:
 * - http/https only, ports 80/443, no credentials in the address.
 * - Every hostname is resolved and every address must be public (no loopback,
 *   private, link-local, carrier-grade NAT, multicast or reserved ranges).
 *   The check runs inside the socket's own DNS lookup, so a second lookup
 *   can't swap in a private address (DNS rebinding).
 * - Redirects are followed by hand, at most 4, each one checked again.
 * - Bodies are capped and requests time out.
 * - Output is plain text and http(s) links only.
 */

import http from 'node:http'
import https from 'node:https'
import dns from 'node:dns'
import net from 'node:net'
import { gunzipSync, brotliDecompressSync, inflateSync } from 'node:zlib'

export type SocialPlatform = 'instagram' | 'tiktok' | 'x' | 'youtube' | 'facebook' | 'linkedin' | 'threads'

export type PreviewSocial = { platform: SocialPlatform; url: string; handle?: string }
export type PreviewPost = { title: string; url: string; date?: string; image?: string }

export type LinkPreview = {
	ok: true
	url: string
	finalUrl: string
	siteName?: string
	title?: string
	description?: string
	image?: string
	icon?: string
	themeColor?: string
	socials: PreviewSocial[]
	feedUrl?: string
	posts: PreviewPost[]
	/** False when the site sends X-Frame-Options or CSP frame-ancestors that block other sites. */
	embeddable: boolean
	fetchedAt: string
}

export class PreviewError extends Error {
	code: string
	status: number
	constructor(code: string, message: string, status = 400) {
		super(message)
		this.code = code
		this.status = status
	}
}

// ---------- address checks ----------

function ipv4ToInt(ip: string): number {
	return ip.split('.').reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0
}

function inV4Range(ip: string, base: string, bits: number): boolean {
	const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0
	return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask)
}

const BLOCKED_V4: Array<[string, number]> = [
	['0.0.0.0', 8],
	['10.0.0.0', 8],
	['100.64.0.0', 10],
	['127.0.0.0', 8],
	['169.254.0.0', 16],
	['172.16.0.0', 12],
	['192.0.0.0', 24],
	['192.0.2.0', 24],
	['192.168.0.0', 16],
	['198.18.0.0', 15],
	['198.51.100.0', 24],
	['203.0.113.0', 24],
	['224.0.0.0', 4],
	['240.0.0.0', 4],
]

export function isPrivateAddress(address: string): boolean {
	const kind = net.isIP(address)
	if (kind === 4) return BLOCKED_V4.some(([base, bits]) => inV4Range(address, base, bits))
	if (kind === 6) {
		const a = address.toLowerCase()
		if (a === '::' || a === '::1') return true
		const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
		if (mapped) return isPrivateAddress(mapped[1])
		if (a.startsWith('::ffff:')) return true
		if (/^f[cd][0-9a-f]{2}:/.test(a)) return true // fc00::/7 unique local
		if (/^fe[89ab][0-9a-f]:/.test(a)) return true // fe80::/10 link-local
		if (a.startsWith('ff')) return true // multicast
		if (a.startsWith('2001:db8') || a.startsWith('64:ff9b')) return true
		return false
	}
	return true
}

const BLOCKED_HOST_SUFFIXES = ['.localhost', '.local', '.internal', '.home', '.lan', '.corp', '.intranet']

/** Parses and checks an address the user gave. Throws PreviewError when it isn't a public web page. */
export function normalizeTargetUrl(input: unknown): URL {
	if (typeof input !== 'string' || !input.trim()) throw new PreviewError('missing_url', 'Add a web address.')
	let raw = input.trim()
	if (raw.length > 2048) throw new PreviewError('bad_url', 'That address is too long.')
	if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`
	let u: URL
	try {
		u = new URL(raw)
	} catch {
		throw new PreviewError('bad_url', 'That doesn’t look like a web address.')
	}
	if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new PreviewError('bad_url', 'Only web pages can be previewed.')
	if (u.username || u.password) throw new PreviewError('bad_url', 'Addresses with sign-in details can’t be previewed.')
	if (u.port && u.port !== '80' && u.port !== '443') throw new PreviewError('bad_url', 'Only standard web ports can be previewed.')
	const host = u.hostname.toLowerCase().replace(/\.$/, '')
	if (!host || host === 'localhost' || BLOCKED_HOST_SUFFIXES.some(s => host.endsWith(s))) {
		throw new PreviewError('blocked_host', 'That address can’t be previewed.')
	}
	const bare = host.replace(/^\[|\]$/g, '')
	if (net.isIP(bare)) {
		if (isPrivateAddress(bare)) throw new PreviewError('blocked_host', 'That address can’t be previewed.')
	} else if (!host.includes('.')) {
		throw new PreviewError('blocked_host', 'That address can’t be previewed.')
	}
	u.hash = ''
	return u
}

/** DNS lookup that refuses private addresses; used as the socket's own lookup. */
function guardedLookup(
	hostname: string,
	options: dns.LookupOptions,
	callback: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void,
) {
	dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
		if (err) return callback(err, '', 0)
		const list = (addresses as dns.LookupAddress[]) || []
		if (list.length === 0 || list.some(a => isPrivateAddress(a.address))) {
			const e: NodeJS.ErrnoException = new Error('blocked_address')
			e.code = 'EBLOCKED'
			return callback(e, '', 0)
		}
		if (options && (options as { all?: boolean }).all) return callback(null, list)
		return callback(null, list[0].address, list[0].family)
	})
}

// ---------- fetching ----------

type FetchResult = { finalUrl: URL; status: number; headers: http.IncomingHttpHeaders; body: string }

const USER_AGENT = 'Mozilla/5.0 (compatible; NILRosterPreview/1.0; +link preview for athletes)'

function requestOnce(url: URL, maxBytes: number, timeoutMs: number, accept: string): Promise<FetchResult> {
	return new Promise((resolve, reject) => {
		const lib = url.protocol === 'https:' ? https : http
		const req = lib.request(
			url,
			{
				method: 'GET',
				lookup: guardedLookup as unknown as net.LookupFunction,
				headers: {
					'user-agent': USER_AGENT,
					accept,
					'accept-language': 'en-US,en;q=0.8',
					'accept-encoding': 'gzip, deflate, br',
				},
				timeout: timeoutMs,
			},
			res => {
				const chunks: Buffer[] = []
				let size = 0
				res.on('data', (c: Buffer) => {
					size += c.length
					if (size > maxBytes) {
						chunks.push(c.subarray(0, Math.max(0, c.length - (size - maxBytes))))
						res.destroy()
						return
					}
					chunks.push(c)
				})
				const finish = () => {
					let buf = Buffer.concat(chunks)
					const enc = String(res.headers['content-encoding'] || '').toLowerCase()
					try {
						if (enc === 'gzip') buf = gunzipSync(buf, { finishFlush: 2 })
						else if (enc === 'br') buf = brotliDecompressSync(buf)
						else if (enc === 'deflate') buf = inflateSync(buf, { finishFlush: 2 })
					} catch {
						// A cut-off compressed body can fail to decode; keep what we have.
					}
					resolve({ finalUrl: url, status: res.statusCode || 0, headers: res.headers, body: buf.subarray(0, maxBytes).toString('utf8') })
				}
				res.on('end', finish)
				res.on('close', finish)
				res.on('error', reject)
			},
		)
		req.on('timeout', () => req.destroy(new PreviewError('timeout', 'The site took too long to answer.', 504)))
		req.on('error', err => {
			const code = (err as NodeJS.ErrnoException).code
			if (code === 'EBLOCKED') reject(new PreviewError('blocked_host', 'That address can’t be previewed.'))
			else if (err instanceof PreviewError) reject(err)
			else reject(new PreviewError('fetch_failed', 'The site couldn’t be reached.', 502))
		})
		req.end()
	})
}

export async function safeFetch(
	start: URL,
	opts: { maxBytes?: number; timeoutMs?: number; maxRedirects?: number; accept?: string } = {},
): Promise<FetchResult> {
	const maxBytes = opts.maxBytes ?? 700_000
	const timeoutMs = opts.timeoutMs ?? 6000
	const maxRedirects = opts.maxRedirects ?? 4
	const accept = opts.accept ?? 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5'
	let current = start
	for (let hop = 0; hop <= maxRedirects; hop++) {
		const res = await requestOnce(current, maxBytes, timeoutMs, accept)
		if (res.status >= 300 && res.status < 400 && res.headers.location) {
			current = normalizeTargetUrl(new URL(String(res.headers.location), current).toString())
			continue
		}
		return res
	}
	throw new PreviewError('too_many_redirects', 'The site redirected too many times.', 502)
}

// ---------- parsing ----------

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' }

export function decodeEntities(s: string): string {
	return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (m, code: string) => {
		const c = code.toLowerCase()
		if (c.startsWith('#x')) {
			const n = parseInt(c.slice(2), 16)
			return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''
		}
		if (c.startsWith('#')) {
			const n = parseInt(c.slice(1), 10)
			return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''
		}
		return ENTITIES[c] ?? m
	})
}

export function cleanText(s: string | undefined, max = 300): string | undefined {
	if (!s) return undefined
	const t = decodeEntities(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' '))
		.replace(/\s+/g, ' ')
		.trim()
	if (!t) return undefined
	return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}

/** Resolves a link against the page and keeps it only if it's http(s). */
export function safeLink(href: string | undefined, base: URL): string | undefined {
	if (!href) return undefined
	try {
		const u = new URL(decodeEntities(href.trim()), base)
		if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined
		if (u.username || u.password) return undefined
		return u.toString()
	} catch {
		return undefined
	}
}

function attr(tag: string, name: string): string | undefined {
	const re = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
	const m = tag.match(re)
	return m ? (m[1] ?? m[2] ?? m[3]) : undefined
}

const SOCIAL_HOSTS: Array<[RegExp, SocialPlatform]> = [
	[/(^|\.)instagram\.com$/, 'instagram'],
	[/(^|\.)tiktok\.com$/, 'tiktok'],
	[/(^|\.)(twitter|x)\.com$/, 'x'],
	[/(^|\.)youtube\.com$|(^|\.)youtu\.be$/, 'youtube'],
	[/(^|\.)facebook\.com$|(^|\.)fb\.com$/, 'facebook'],
	[/(^|\.)linkedin\.com$/, 'linkedin'],
	[/(^|\.)threads\.(net|com)$/, 'threads'],
]

const SHARE_PATH = /\/(intent|share|sharer|sharing|dialog|hashtag|explore|search|watch|embed|p|reel|status|plugins|tr)(\/|$|\.php)/i

/** Turns a link into a social profile if it points to one (not a share button or a single post). */
export function toSocialProfile(href: string): PreviewSocial | undefined {
	let u: URL
	try {
		u = new URL(href)
	} catch {
		return undefined
	}
	if (u.protocol !== 'https:' && u.protocol !== 'http:') return undefined
	const host = u.hostname.toLowerCase()
	const hit = SOCIAL_HOSTS.find(([re]) => re.test(host))
	if (!hit) return undefined
	const platform = hit[1]
	const path = u.pathname.replace(/\/+$/, '')
	if (!path || path === '/' || SHARE_PATH.test(path)) return undefined
	const first = path.split('/').filter(Boolean)
	let handle: string | undefined
	let keep = 1
	if (platform === 'youtube') {
		const at = first.findIndex(seg => seg.startsWith('@'))
		if (at === 0) handle = first[0]
		else if (['c', 'user', 'channel'].includes(first[0]) && first[1]) {
			handle = first[1]
			keep = 2
		} else return undefined
	} else if (platform === 'linkedin') {
		if (!['company', 'school', 'in', 'showcase'].includes(first[0]) || !first[1]) return undefined
		handle = first[1]
		keep = 2
	} else if (platform === 'facebook') {
		if (['pages', 'groups', 'people'].includes(first[0])) {
			handle = first[first.length - 1]
			keep = first.length
		} else handle = first[0]
	} else {
		handle = first[0]
	}
	if (!handle || handle.length > 80 || !/^[@\w.%-]+$/.test(handle)) return undefined
	let shown = handle
	try {
		shown = decodeURIComponent(handle)
	} catch {
		// keep the raw handle
	}
	if (platform !== 'youtube' && platform !== 'linkedin' && platform !== 'facebook') shown = shown.replace(/^@?/, '@')
	const cleanHost = host.replace(/^(m|mobile)\./, 'www.')
	return { platform, url: `https://${cleanHost}/${first.slice(0, keep).join('/')}`, handle: shown }
}

export type HtmlMeta = {
	siteName?: string
	title?: string
	description?: string
	image?: string
	icon?: string
	themeColor?: string
	socials: PreviewSocial[]
	feedUrl?: string
	looksLikeSidearm: boolean
}

export function parseHtmlMeta(html: string, base: URL): HtmlMeta {
	const head = html.slice(0, 600_000)
	const meta = new Map<string, string>()
	for (const m of head.matchAll(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
		const tag = m[0]
		const key = (attr(tag, 'property') || attr(tag, 'name') || attr(tag, 'itemprop') || '').toLowerCase()
		const content = attr(tag, 'content')
		if (key && content && !meta.has(key)) meta.set(key, content)
	}
	const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]

	let icon: string | undefined
	let appleIcon: string | undefined
	let feedUrl: string | undefined
	for (const m of head.matchAll(/<link\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
		const tag = m[0]
		const rel = (attr(tag, 'rel') || '').toLowerCase()
		const href = attr(tag, 'href')
		const type = (attr(tag, 'type') || '').toLowerCase()
		if (!href) continue
		if (rel.includes('apple-touch-icon') && !appleIcon) appleIcon = safeLink(href, base)
		else if (/(^|\s)icon(\s|$)/.test(rel) && !icon) icon = safeLink(href, base)
		if (rel.includes('alternate') && (type.includes('rss') || type.includes('atom')) && !feedUrl) feedUrl = safeLink(href, base)
	}

	const socials: PreviewSocial[] = []
	const seen = new Set<string>()
	for (const m of head.matchAll(/<a\b[^>]*\shref\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
		const href = safeLink(m[1] ?? m[2], base)
		if (!href) continue
		const s = toSocialProfile(href)
		if (!s || seen.has(s.platform)) continue
		seen.add(s.platform)
		socials.push(s)
		if (socials.length >= 7) break
	}

	const themeColor = meta.get('theme-color')
	return {
		siteName: cleanText(meta.get('og:site_name'), 80),
		title: cleanText(meta.get('og:title') || meta.get('twitter:title') || titleTag, 140),
		description: cleanText(meta.get('og:description') || meta.get('description') || meta.get('twitter:description'), 320),
		image: safeLink(meta.get('og:image:secure_url') || meta.get('og:image') || meta.get('twitter:image') || meta.get('twitter:image:src') || meta.get('image'), base),
		icon: appleIcon || icon || safeLink('/favicon.ico', base),
		themeColor: themeColor && /^#[0-9a-f]{3,8}$/i.test(themeColor.trim()) ? themeColor.trim() : undefined,
		socials,
		feedUrl,
		looksLikeSidearm: /sidearm/i.test(head),
	}
}

export function parseFeed(xml: string, base: URL, limit = 6): PreviewPost[] {
	const posts: PreviewPost[] = []
	const isAtom = /<feed\b/i.test(xml.slice(0, 2000)) && !/<rss\b/i.test(xml.slice(0, 2000))
	const blocks = isAtom ? xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi) : xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)
	for (const b of blocks) {
		const block = b[0]
		const title = cleanText(block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 160)
		let link: string | undefined
		if (isAtom) {
			const linkTags = [...block.matchAll(/<link\b[^>]*>/gi)].map(x => x[0])
			const alt = linkTags.find(t => !attr(t, 'rel') || attr(t, 'rel') === 'alternate') || linkTags[0]
			link = alt ? safeLink(attr(alt, 'href'), base) : undefined
		} else {
			const raw = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1]
			link = safeLink(raw ? cleanText(raw, 2048) : undefined, base) || safeLink(block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i)?.[1]?.trim(), base)
		}
		const dateRaw = block.match(/<(pubDate|updated|published|dc:date)[^>]*>([\s\S]*?)<\/\1>/i)?.[2]
		const d = dateRaw ? new Date(cleanText(dateRaw, 80) || '') : undefined
		const imgTag =
			block.match(/<media:(?:content|thumbnail)\b[^>]*>/i)?.[0] ||
			block.match(/<enclosure\b[^>]*type\s*=\s*["']image[^>]*>/i)?.[0] ||
			block.match(/<enclosure\b[^>]*>/i)?.[0]
		let image = imgTag ? safeLink(attr(imgTag, 'url'), base) : undefined
		if (!image) {
			const inline = block.match(/<img\b[^>]*>/i)?.[0] || decodeEntities(block).match(/<img\b[^>]*>/i)?.[0]
			image = inline ? safeLink(attr(inline, 'src'), base) : undefined
		}
		if (image && !/\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(image) && imgTag && !/image/i.test(attr(imgTag, 'type') || attr(imgTag, 'medium') || 'image')) image = undefined
		if (!title || !link) continue
		posts.push({ title, url: link, date: d && !isNaN(d.getTime()) ? d.toISOString() : undefined, image })
		if (posts.length >= limit) break
	}
	return posts
}

/** True unless the response says other sites may not frame it. */
export function isEmbeddable(headers: http.IncomingHttpHeaders): boolean {
	const xfo = String(headers['x-frame-options'] || '').toLowerCase()
	if (xfo.includes('deny') || xfo.includes('sameorigin')) return false
	const csp = String(headers['content-security-policy'] || '').toLowerCase()
	const fa = csp.match(/frame-ancestors([^;]*)/)
	if (fa) {
		const v = fa[1].trim()
		if (!v.includes('*')) return false
	}
	return true
}

// ---------- main ----------

export async function buildLinkPreview(input: unknown): Promise<LinkPreview> {
	const target = normalizeTargetUrl(input)
	const page = await safeFetch(target)
	if (page.status >= 400) throw new PreviewError('site_error', `The site answered with an error (${page.status}).`, 502)
	const type = String(page.headers['content-type'] || '').toLowerCase()
	if (type && !type.includes('html') && !type.includes('xml')) throw new PreviewError('not_html', 'That address isn’t a web page.', 422)

	const meta = parseHtmlMeta(page.body, page.finalUrl)
	let posts: PreviewPost[] = []
	let feedUrl = meta.feedUrl
	const candidates: string[] = []
	if (feedUrl) candidates.push(feedUrl)
	else {
		if (meta.looksLikeSidearm) candidates.push(new URL('/rss.aspx', page.finalUrl).toString())
		candidates.push(new URL('/feed', page.finalUrl).toString())
	}
	for (const c of candidates) {
		try {
			const feed = await safeFetch(normalizeTargetUrl(c), {
				maxBytes: 500_000,
				timeoutMs: 4000,
				accept: 'application/rss+xml,application/atom+xml,application/xml;q=0.9,text/xml;q=0.8',
			})
			if (feed.status >= 400 || !/<(rss|feed|rdf)\b/i.test(feed.body.slice(0, 3000))) continue
			posts = parseFeed(feed.body, feed.finalUrl)
			if (posts.length) {
				feedUrl = feed.finalUrl.toString()
				break
			}
		} catch {
			// A missing or slow feed just means no recent posts.
		}
	}

	return {
		ok: true,
		url: target.toString(),
		finalUrl: page.finalUrl.toString(),
		siteName: meta.siteName,
		title: meta.title,
		description: meta.description,
		image: meta.image,
		icon: meta.icon,
		themeColor: meta.themeColor,
		socials: meta.socials,
		feedUrl: posts.length ? feedUrl : undefined,
		posts,
		embeddable: isEmbeddable(page.headers),
		fetchedAt: new Date().toISOString(),
	}
}
