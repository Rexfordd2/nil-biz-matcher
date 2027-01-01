import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { readFileSync } from 'node:fs'
import { buildPortfolioModel } from '../model'
import { SAMPLE_PORTFOLIO_ATHLETE } from '../sampleAthlete'
import { isShareSlug, newShareSlug, sanitizeSharedModel, shareUrl, withSignedMedia, cloudPathsIn } from '../shareModel'
import { validateContactRequest } from '../contactRequest'
import { cloudPathOf, cloudSrc, isCloudMedia, pathBelongsTo } from '../cloudPath'
import { cleanPosts, MAX_PHOTO_POSTS } from '../media'
import { getSharedPortfolio, ownedCloudPaths, sendContactRequest, type ShareStore } from '../../../api/_lib/portfolioShare'
import { slugFromPath } from '../../pages/SharedPortfolio'
import MediaKitSheet from '../../components/portfolio/MediaKitSheet'
import type { AthleteProfile } from '../../types'

const UID = '0b5b3c1e-3f1a-4a52-9a77-5a1f3c2d4e5f'
const OTHER = '11111111-2222-4333-8444-555555555555'

function athlete(extra: Partial<AthleteProfile> = {}): AthleteProfile {
	return {
		...SAMPLE_PORTFOLIO_ATHLETE,
		location: 'Austin, TX',
		socialHandles: [{ platform: 'Instagram', handle: '@jordan', url: 'https://instagram.com/jordan' }],
		portfolio: {
			...(SAMPLE_PORTFOLIO_ATHLETE.portfolio || {}),
			posts: [
				{ id: 'c1', kind: 'photo', src: cloudSrc(`${UID}/abcd1234.jpg`), createdAt: 1 },
				{ id: 'c2', kind: 'video', src: cloudSrc(`${UID}/vid12345.mp4`), createdAt: 2 },
				{ id: 'd1', kind: 'video', src: 'device:xyz', createdAt: 3 },
			],
			references: [
				{ id: 'r1', role: 'Head coach', organization: 'Central High', name: 'Pat Lee', namePublic: true, quote: 'Works harder than anyone on the team.' },
				{ id: 'r2', role: 'Trainer', name: 'Sam Roe', namePublic: false, quote: 'Shows up early every day.' },
				{ id: 'r3', role: '', quote: 'No role, so it is dropped.' },
			],
		},
		...extra,
	} as AthleteProfile
}

describe('cloud paths', () => {
	it('accepts only a user folder and a known file type', () => {
		expect(isCloudMedia(cloudSrc(`${UID}/abcd1234.jpg`))).toBe(true)
		expect(cloudPathOf(`cloud:${UID}/../x.jpg`)).toBeUndefined()
		expect(cloudPathOf(`cloud:${UID}/abcd1234.exe`)).toBeUndefined()
		expect(cloudPathOf('cloud:not-a-uuid/abcd1234.jpg')).toBeUndefined()
		expect(pathBelongsTo(`${UID}/abcd1234.jpg`, UID)).toBe(true)
		expect(pathBelongsTo(`${UID}/abcd1234.jpg`, OTHER)).toBe(false)
	})

	it('does not count cloud photos toward the on-device photo limit', () => {
		const many = Array.from({ length: MAX_PHOTO_POSTS + 3 }, (_, i) => ({ id: `p${i}`, kind: 'photo', src: cloudSrc(`${UID}/ph${String(i).padStart(4, '0')}.jpg`), createdAt: i }))
		expect(cleanPosts(many)).toHaveLength(MAX_PHOTO_POSTS + 3)
	})
})

describe('portfolio model for sharing', () => {
	it('keeps cloud posts for the share copy, drops device videos, and shows names only when allowed', () => {
		const m = buildPortfolioModel(athlete(), { minorsMode: false, keepCloudPaths: true })
		expect(m.posts.map(p => p.id)).toEqual(['c1', 'c2'])
		expect(cloudPathsIn(m)).toEqual([`${UID}/abcd1234.jpg`, `${UID}/vid12345.mp4`])
		expect(m.references).toHaveLength(2)
		expect(m.references[0].name).toBe('Pat Lee')
		expect(m.references[1].name).toBeUndefined()
	})

	it("hides reference names in minors' mode", () => {
		const m = buildPortfolioModel(athlete(), { minorsMode: true, keepCloudPaths: true })
		expect(m.references.every(r => r.name === undefined)).toBe(true)
	})

	it('shows cloud posts to the owner only once they have a signed link', () => {
		const none = buildPortfolioModel(athlete(), { minorsMode: false, owner: true })
		expect(none.posts.find(p => p.id === 'c1')).toBeUndefined()
		const signed = buildPortfolioModel(athlete(), { minorsMode: false, owner: true, mediaUrls: { [`${UID}/abcd1234.jpg`]: 'https://x.supabase.co/storage/v1/object/sign/a.jpg?token=t' } })
		expect(signed.posts.find(p => p.id === 'c1')?.image).toContain('https://')
	})
})

describe('sanitizeSharedModel', () => {
	it('strips unsafe links and extra fields from a tampered copy', () => {
		const m = buildPortfolioModel(athlete(), { minorsMode: false, keepCloudPaths: true }) as unknown as Record<string, unknown>
		const tampered = {
			...m,
			evil: '<script>',
			heroImage: 'javascript:alert(1)',
			deckUrl: 'http://not-https.example.com',
			socials: [{ platform: 'IG', handle: '@a', url: 'javascript:alert(1)' }],
			posts: [{ id: 'x', kind: 'video', fileUrl: 'javascript:alert(1)' }, { id: 'y', kind: 'video', src: 'device:abc' }, ...(m.posts as unknown[])],
		}
		const clean = sanitizeSharedModel(tampered)!
		expect(clean).not.toBeNull()
		expect(JSON.stringify(clean)).not.toContain('javascript:')
		expect(JSON.stringify(clean)).not.toContain('<script>')
		expect((clean as unknown as Record<string, unknown>).evil).toBeUndefined()
		expect(clean.heroImage).toBeUndefined()
		expect(clean.deckUrl).toBeUndefined()
		expect(clean.posts.map(p => p.id)).toEqual(['c1', 'c2'])
	})

	it("re-applies minors' rules even if the copy says otherwise", () => {
		const m = buildPortfolioModel(athlete(), { minorsMode: false, keepCloudPaths: true })
		const clean = sanitizeSharedModel({ ...m, minorsMode: true })!
		expect(clean.location).toBeUndefined()
		expect(clean.socials.every(s => !s.url)).toBe(true)
		expect(clean.references.every(r => !r.name)).toBe(true)
	})

	it('fills signed links and drops cloud posts that have none', () => {
		const clean = sanitizeSharedModel(buildPortfolioModel(athlete(), { minorsMode: false, keepCloudPaths: true }))!
		const out = withSignedMedia(clean, { [`${UID}/vid12345.mp4`]: 'https://x.supabase.co/v.mp4?token=1' })
		expect(out.posts.map(p => p.id)).toEqual(['c2'])
		expect(out.posts[0].fileUrl).toBe('https://x.supabase.co/v.mp4?token=1')
	})

	it('refuses something that is not a page', () => {
		expect(sanitizeSharedModel(null)).toBeNull()
		expect(sanitizeSharedModel([])).toBeNull()
		expect(sanitizeSharedModel({ name: '' })).toBeNull()
	})
})

describe('share links', () => {
	it('makes 12-character slugs without look-alike letters', () => {
		const s = newShareSlug()
		expect(s).toHaveLength(12)
		expect(isShareSlug(s)).toBe(true)
		expect(/[0O1lI]/.test(s)).toBe(false)
		expect(shareUrl('abcdefghjk', 'https://athlete-ledger.vercel.app')).toBe('https://athlete-ledger.vercel.app/p/abcdefghjk')
	})

	it('reads the slug from the page address', () => {
		expect(slugFromPath('/p/abcdefghjk')).toBe('abcdefghjk')
		expect(slugFromPath('/p/abc')).toBeNull()
		expect(slugFromPath('/p/abcdefghjk/../x')).toBeNull()
	})
})

describe('contact requests', () => {
	const good = { senderName: 'Coach Kim', senderRole: 'college_coach', senderEmail: 'kim@school.edu', message: 'We would like to talk about a visit.' }
	it('accepts a real message and rejects bad ones', () => {
		expect(validateContactRequest(good).ok).toBe(true)
		expect(validateContactRequest({ ...good, senderEmail: 'nope' }).ok).toBe(false)
		expect(validateContactRequest({ ...good, senderRole: 'hacker' }).ok).toBe(false)
		expect(validateContactRequest({ ...good, message: 'hi' }).ok).toBe(false)
		expect(validateContactRequest({ ...good, message: 'see https://a.com https://b.com https://c.com now' }).ok).toBe(false)
	})
})

function store(row: Awaited<ReturnType<ShareStore['getShare']>>) {
	const inserted: Record<string, unknown>[] = []
	const signed: string[][] = []
	const s: ShareStore = {
		getShare: async () => row,
		bumpViews: async () => undefined,
		signPaths: async paths => {
			signed.push(paths)
			return Object.fromEntries(paths.map(p => [p, `https://signed/${p}`]))
		},
		insertContact: async r => {
			inserted.push(r)
			return true
		},
	}
	return { s, inserted, signed }
}

describe('share route', () => {
	const model = { name: 'Jordan', posts: [{ id: 'a', kind: 'photo', cloudPath: `${UID}/abcd1234.jpg` }, { id: 'b', kind: 'photo', cloudPath: `${OTHER}/steal123.jpg` }] }

	it('signs only files in the owner folder', async () => {
		expect(ownedCloudPaths(model, UID)).toEqual([`${UID}/abcd1234.jpg`])
		const { s, signed } = store({ user_id: UID, model, revoked_at: null, view_count: 0 })
		const res = await getSharedPortfolio(s, 'abcdefghjk')
		expect(res.status).toBe(200)
		expect(signed).toEqual([[`${UID}/abcd1234.jpg`]])
	})

	it('answers not found for a turned-off or bad link', async () => {
		expect((await getSharedPortfolio(store({ user_id: UID, model, revoked_at: '2027-01-01', view_count: 0 }).s, 'abcdefghjk')).status).toBe(404)
		expect((await getSharedPortfolio(store(null).s, 'abcdefghjk')).status).toBe(404)
		expect((await getSharedPortfolio(store(null).s, '../etc')).status).toBe(404)
	})

	it('quietly drops bot messages and saves real ones to the owner', async () => {
		const bot = store({ user_id: UID, model, revoked_at: null, view_count: 0 })
		const r1 = await sendContactRequest(bot.s, 'abcdefghjk', { website: 'spam.biz', senderName: 'x' })
		expect(r1.status).toBe(200)
		expect(bot.inserted).toHaveLength(0)
		const real = store({ user_id: UID, model, revoked_at: null, view_count: 0 })
		const r2 = await sendContactRequest(real.s, 'abcdefghjk', { senderName: 'Coach Kim', senderRole: 'recruiter', senderEmail: 'kim@school.edu', message: 'Can we set up a call next week?' })
		expect(r2.status).toBe(200)
		expect(real.inserted[0].user_id).toBe(UID)
	})
})

describe('media kit', () => {
	it('shows the page facts and the link, and no device video', () => {
		const m = buildPortfolioModel(athlete(), { minorsMode: false, keepCloudPaths: true })
		const html = renderToStaticMarkup(createElement(MediaKitSheet, { model: m, link: 'https://athlete-ledger.vercel.app/p/abcdefghjk', rates: [{ id: 'x', label: 'Instagram post', unit: 'per post', low: 100, high: 200, how: '' }] }))
		expect(html).toContain(m.name)
		expect(html).toContain('/p/abcdefghjk')
		expect(html).toContain('$100 to $200')
		expect(html).not.toContain('device:')
	})
})

describe('sharing migration', () => {
	const sql = readFileSync('supabase/migrations/20270101_portfolio_sharing_and_media.sql', 'utf8')
	it('needs a guardian for minors, keeps storage private and lets no one insert messages from the browser', () => {
		expect(sql).toMatch(/NOT minors_mode OR guardian_approved_by IS NOT NULL/)
		expect(sql).toMatch(/'portfolio-media'[^;]*false/s)
		expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/i)
		expect(sql).not.toMatch(/portfolio_contact_requests\s+FOR\s+INSERT/i)
	})
})
