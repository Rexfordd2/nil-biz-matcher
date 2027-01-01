import { describe, expect, it } from 'vitest'
import {
	isEmbeddable,
	isPrivateAddress,
	normalizeTargetUrl,
	parseFeed,
	parseHtmlMeta,
	safeLink,
	toSocialProfile,
} from './linkPreview'

describe('normalizeTargetUrl', () => {
	it('adds https to a bare domain and drops the hash', () => {
		expect(normalizeTargetUrl('example.com/about#team').toString()).toBe('https://example.com/about')
	})

	it.each([
		'javascript:alert(1)',
		'file:///etc/passwd',
		'ftp://example.com',
		'http://localhost:3000',
		'http://127.0.0.1',
		'http://10.0.0.5/admin',
		'http://169.254.169.254/latest/meta-data',
		'http://[::1]/',
		'http://192.168.1.1',
		'https://user:pass@example.com',
		'https://example.com:8443',
		'http://printer.local',
		'http://intranet',
		'',
	])('refuses %s', bad => {
		expect(() => normalizeTargetUrl(bad)).toThrow()
	})
})

describe('isPrivateAddress', () => {
	it('flags private, loopback, link-local and mapped addresses', () => {
		for (const ip of ['10.1.2.3', '172.20.0.1', '192.168.0.9', '127.0.0.1', '100.64.1.1', '169.254.1.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '224.0.0.1']) {
			expect(isPrivateAddress(ip), ip).toBe(true)
		}
	})
	it('allows public addresses', () => {
		for (const ip of ['8.8.8.8', '151.101.1.69', '2606:4700:4700::1111']) {
			expect(isPrivateAddress(ip), ip).toBe(false)
		}
	})
})

describe('safeLink', () => {
	const base = new URL('https://brand.example/shop/')
	it('resolves relative links and keeps only http(s)', () => {
		expect(safeLink('/img/hero.jpg', base)).toBe('https://brand.example/img/hero.jpg')
		expect(safeLink('javascript:alert(1)', base)).toBeUndefined()
		expect(safeLink('data:image/png;base64,AAAA', base)).toBeUndefined()
	})
})

describe('toSocialProfile', () => {
	it('reads profiles and trims to the profile root', () => {
		expect(toSocialProfile('https://www.instagram.com/brandco/')).toEqual({ platform: 'instagram', url: 'https://www.instagram.com/brandco', handle: '@brandco' })
		expect(toSocialProfile('https://www.tiktok.com/@brandco/video/123')).toMatchObject({ platform: 'tiktok', handle: '@brandco', url: 'https://www.tiktok.com/@brandco' })
		expect(toSocialProfile('https://twitter.com/brandco')).toMatchObject({ platform: 'x', handle: '@brandco' })
		expect(toSocialProfile('https://www.youtube.com/@brandco/videos')).toMatchObject({ platform: 'youtube', handle: '@brandco', url: 'https://www.youtube.com/@brandco' })
		expect(toSocialProfile('https://www.linkedin.com/company/brand-co/')).toMatchObject({ platform: 'linkedin', handle: 'brand-co' })
	})
	it('ignores share buttons, single posts and home pages', () => {
		expect(toSocialProfile('https://twitter.com/intent/tweet?text=hi')).toBeUndefined()
		expect(toSocialProfile('https://www.facebook.com/sharer/sharer.php?u=x')).toBeUndefined()
		expect(toSocialProfile('https://www.instagram.com/p/AbC123/')).toBeUndefined()
		expect(toSocialProfile('https://www.youtube.com/watch?v=1')).toBeUndefined()
		expect(toSocialProfile('https://www.instagram.com/')).toBeUndefined()
		expect(toSocialProfile('https://example.com/instagram')).toBeUndefined()
	})
})

describe('parseHtmlMeta', () => {
	const html = `<!doctype html><html><head>
		<title>Fallback title</title>
		<meta property="og:title" content="Riverside Coffee &amp; Co">
		<meta property="og:site_name" content="Riverside">
		<meta name="description" content="Small-batch <b>coffee</b> since 1998.">
		<meta property="og:image" content="/images/share.jpg">
		<meta name="theme-color" content="#0E2347">
		<link rel="icon" href="/favicon.png">
		<link rel="alternate" type="application/rss+xml" href="/news/feed.xml">
	</head><body>
		<a href="https://www.instagram.com/riversidecoffee">IG</a>
		<a href='https://twitter.com/intent/tweet?url=x'>share</a>
		<a href="https://www.tiktok.com/@riversidecoffee">TT</a>
		<a href="javascript:void(0)">nope</a>
	</body></html>`
	const meta = parseHtmlMeta(html, new URL('https://riverside.example/'))

	it('reads title, summary, image, icon, theme color and feed', () => {
		expect(meta.title).toBe('Riverside Coffee & Co')
		expect(meta.siteName).toBe('Riverside')
		expect(meta.description).toBe('Small-batch coffee since 1998.')
		expect(meta.image).toBe('https://riverside.example/images/share.jpg')
		expect(meta.icon).toBe('https://riverside.example/favicon.png')
		expect(meta.themeColor).toBe('#0E2347')
		expect(meta.feedUrl).toBe('https://riverside.example/news/feed.xml')
	})

	it('finds social profiles and skips share links', () => {
		expect(meta.socials.map(s => s.platform)).toEqual(['instagram', 'tiktok'])
	})

	it('drops a theme color that is not a hex color', () => {
		const m = parseHtmlMeta('<meta name="theme-color" content="red; background:url(x)">', new URL('https://a.example'))
		expect(m.themeColor).toBeUndefined()
	})
})

describe('parseFeed', () => {
	it('reads RSS items with dates and images', () => {
		const xml = `<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
			<item><title><![CDATA[Wildcats sign <em>new</em> partner]]></title><link>https://u.example/news/1</link>
			<pubDate>Tue, 29 Dec 2026 18:00:00 GMT</pubDate><media:content url="https://u.example/p/1.jpg" medium="image"/></item>
			<item><title>Camp dates announced</title><link>/news/2</link><enclosure url="/p/2.png" type="image/png"/></item>
			<item><title>No link</title></item>
		</channel></rss>`
		const posts = parseFeed(xml, new URL('https://u.example/'))
		expect(posts).toHaveLength(2)
		expect(posts[0]).toMatchObject({ title: 'Wildcats sign new partner', url: 'https://u.example/news/1', image: 'https://u.example/p/1.jpg' })
		expect(posts[0].date).toBe('2026-12-29T18:00:00.000Z')
		expect(posts[1]).toMatchObject({ url: 'https://u.example/news/2', image: 'https://u.example/p/2.png' })
	})

	it('reads Atom entries', () => {
		const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Spring drop</title><link rel="alternate" href="https://b.example/blog/spring"/><updated>2026-12-01T10:00:00Z</updated></entry></feed>`
		expect(parseFeed(xml, new URL('https://b.example/'))).toEqual([
			{ title: 'Spring drop', url: 'https://b.example/blog/spring', date: '2026-12-01T10:00:00.000Z', image: undefined },
		])
	})

	it('keeps only http(s) links from a feed', () => {
		const xml = `<rss><channel><item><title>x</title><link>javascript:alert(1)</link></item></channel></rss>`
		expect(parseFeed(xml, new URL('https://c.example/'))).toEqual([])
	})
})

describe('isEmbeddable', () => {
	it('reads frame headers', () => {
		expect(isEmbeddable({})).toBe(true)
		expect(isEmbeddable({ 'x-frame-options': 'SAMEORIGIN' })).toBe(false)
		expect(isEmbeddable({ 'content-security-policy': "default-src 'self'; frame-ancestors 'self'" })).toBe(false)
		expect(isEmbeddable({ 'content-security-policy': 'frame-ancestors *' })).toBe(true)
	})
})
