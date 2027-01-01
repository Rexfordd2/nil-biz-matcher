import { describe, it, expect } from 'vitest'
import { DESIGNS, contrast, designTokens, hexColor, readableOn } from '../designs'
import { cleanPosts, isDeviceVideo, parseVideoLink, MAX_PHOTO_POSTS } from '../media'
import { buildPortfolioModel } from '../model'
import { SAMPLE_PORTFOLIO_ATHLETE } from '../sampleAthlete'
import type { PortfolioPost } from '../../types'

describe('portfolio designs', () => {
	it('offers five designs', () => {
		expect(DESIGNS.map(d => d.id)).toEqual(['primetime', 'frontpage', 'mixtape', 'letterman', 'voltage'])
	})

	it('keeps brand-colored text readable on every design', () => {
		for (const d of DESIGNS) {
			for (const c of ['#111111', '#ffffff', '#ccff00', '#13203b', '#f1b82d', '#9e1b32']) {
				const t = designTokens(d.id, c)
				expect(contrast(t.accentText, t.bg)).toBeGreaterThanOrEqual(2.9)
				expect(contrast(t.accentInk, t.primary)).toBeGreaterThanOrEqual(4.5)
			}
		}
	})

	it('falls back safely on bad input', () => {
		const t = designTokens('nope', 'red; background:url(x)')
		expect(t.design).toBe('primetime')
		expect(t.primary).toBe('#b08d57')
		expect(hexColor('#ABC')).toBe('#aabbcc')
		expect(readableOn('#0b1428', '#0b1428', '#fbf7ee')).not.toBe('#0b1428')
	})
})

describe('portfolio posts', () => {
	it('reads video links', () => {
		expect(parseVideoLink('https://youtu.be/dQw4w9WgXcQ')?.embedUrl).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&playsinline=1')
		expect(parseVideoLink('https://www.youtube.com/shorts/abcdef12345')?.embedUrl).toContain('/embed/abcdef12345')
		expect(parseVideoLink('https://vimeo.com/123456789')?.embedUrl).toBe('https://player.vimeo.com/video/123456789?dnt=1')
		expect(parseVideoLink('https://www.hudl.com/video/3/123/abc')).toMatchObject({ platform: 'Hudl', embedUrl: undefined })
		expect(parseVideoLink('javascript:alert(1)')).toBeUndefined()
		expect(parseVideoLink('http://youtube.com/watch?v=abcdefghijk')).toBeUndefined()
	})

	it('caps photos and drops bad posts', () => {
		const photos: PortfolioPost[] = Array.from({ length: 20 }, (_, i) => ({ id: `p${i}`, kind: 'photo', src: 'https://example.com/a.jpg', createdAt: i }))
		const bad = [{ id: 'x', kind: 'audio', src: 'a' }, null, { id: 'y', kind: 'photo' }]
		const out = cleanPosts([...photos, ...bad])
		expect(out).toHaveLength(MAX_PHOTO_POSTS)
		expect(isDeviceVideo('device:abc123')).toBe(true)
		expect(isDeviceVideo('device:../x')).toBe(false)
	})

	it('shows device videos only on the owner preview, and drawn pictures only for the demo athlete', () => {
		const a = {
			...SAMPLE_PORTFOLIO_ATHLETE,
			portfolio: {
				posts: [
					{ id: 'v1', kind: 'video', src: 'device:abc123', createdAt: 1 },
					{ id: 'v2', kind: 'video', src: 'https://youtu.be/dQw4w9WgXcQ', caption: 'Highlights', createdAt: 2 },
					{ id: 'p1', kind: 'photo', src: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', createdAt: 3 },
					{ id: 'p2', kind: 'photo', src: 'javascript:alert(1)', createdAt: 4 },
				] as PortfolioPost[],
			},
		}
		expect(buildPortfolioModel(a, { minorsMode: false }).posts.map(p => p.id)).toEqual(['v2'])
		expect(buildPortfolioModel(a, { minorsMode: false, owner: true }).posts.map(p => p.id)).toEqual(['v1', 'v2'])
		expect(buildPortfolioModel(a, { minorsMode: false, sample: true }).posts.map(p => p.id)).toEqual(['v2', 'p1'])
	})

	it('uses the chosen design and colors, and lists checked numbers', () => {
		const m = buildPortfolioModel({ ...SAMPLE_PORTFOLIO_ATHLETE, portfolio: { design: 'voltage', primary: '#5b2a86', secondary: '#f2c14e' } }, { minorsMode: false })
		expect(m.design).toBe('voltage')
		expect(m.accent).toBe('#5b2a86')
		expect(m.tokens.secondary).toBe('#f2c14e')
		expect(m.stats.find(s => s.label === '100m best')?.verifiedBy).toBe('FAT timing')
		expect(m.proof.map(p => p.source)).toContain('Verified by Vanta')
		expect(m.proof.find(p => p.label === 'Training sessions logged')?.value).toBe('4')
	})
})
