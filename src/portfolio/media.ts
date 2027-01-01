import type { PortfolioPost } from '../types'
import { safeHref } from '../atlas/links'
import { isCloudMedia } from './cloudPath'

export const MAX_POSTS = 24
/** Photos saved inside the profile itself. Photos in cloud storage don't count. */
export const MAX_PHOTO_POSTS = 12
/** Longest side of an uploaded photo after resizing. */
export const PHOTO_EDGE = 1280
export const MAX_DEVICE_VIDEO_BYTES = 200 * 1024 * 1024

export type VideoLink = { platform: string; url: string; embedUrl?: string }

const PLATFORMS: Array<[RegExp, string]> = [
	[/(^|\.)hudl\.com$/, 'Hudl'],
	[/(^|\.)tiktok\.com$/, 'TikTok'],
	[/(^|\.)instagram\.com$/, 'Instagram'],
	[/(^|\.)(x|twitter)\.com$/, 'X'],
	[/(^|\.)facebook\.com$|(^|\.)fb\.watch$/, 'Facebook'],
	[/(^|\.)maxpreps\.com$/, 'MaxPreps'],
	[/(^|\.)vimeo\.com$/, 'Vimeo'],
	[/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
]

/** Reads a video link. YouTube and Vimeo play on the page; the rest open on their own site. */
export function parseVideoLink(raw: string): VideoLink | undefined {
	const href = safeHref(raw)
	if (!href || !/^https:/i.test(href)) return undefined
	const u = new URL(href)
	const host = u.hostname.toLowerCase().replace(/^www\.|^m\./, '')
	const platform = PLATFORMS.find(([re]) => re.test(host))?.[1] || 'Video'
	let embedUrl: string | undefined
	if (platform === 'YouTube') {
		const id = host === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
		if (id && /^[\w-]{6,20}$/.test(id)) embedUrl = `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`
	}
	if (platform === 'Vimeo') {
		const id = u.pathname.match(/^\/(\d{5,12})/)?.[1]
		if (id) embedUrl = `https://player.vimeo.com/video/${id}?dnt=1`
	}
	return { platform, url: href, embedUrl }
}

export function isDeviceVideo(src: string): boolean {
	return /^device:[\w-]{4,64}$/.test(src)
}

export function newPostId(): string {
	return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/** Keeps only posts that are well formed, newest first, within the limits. */
export function cleanPosts(input: unknown): PortfolioPost[] {
	if (!Array.isArray(input)) return []
	const out: PortfolioPost[] = []
	let photos = 0
	for (const p of input as PortfolioPost[]) {
		if (!p || typeof p !== 'object' || (p.kind !== 'photo' && p.kind !== 'video') || typeof p.src !== 'string') continue
		if (p.kind === 'photo' && !isCloudMedia(p.src)) {
			if (photos >= MAX_PHOTO_POSTS) continue
			photos++
		}
		out.push({ id: String(p.id || newPostId()).slice(0, 40), kind: p.kind, src: p.src, caption: typeof p.caption === 'string' ? p.caption.slice(0, 280) : undefined, createdAt: Number(p.createdAt) || 0 })
		if (out.length >= MAX_POSTS) break
	}
	return out
}

/**
 * Shrinks a photo on the device before it is saved. Redrawing it also drops the
 * camera's hidden details, such as where the photo was taken.
 */
export async function resizePhoto(file: File, edge = PHOTO_EDGE): Promise<string> {
	if (!/^image\/(png|jpe?g|webp|gif|heic|heif|avif)$/i.test(file.type)) throw new Error('That file is not a photo.')
	const url = URL.createObjectURL(file)
	try {
		const img = await new Promise<HTMLImageElement>((resolve, reject) => {
			const i = new Image()
			i.onload = () => resolve(i)
			i.onerror = () => reject(new Error("That photo couldn't be read."))
			i.src = url
		})
		const scale = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight))
		const canvas = document.createElement('canvas')
		canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
		canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
		const ctx = canvas.getContext('2d')
		if (!ctx) throw new Error("That photo couldn't be read.")
		ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
		return canvas.toDataURL('image/jpeg', 0.82)
	} finally {
		URL.revokeObjectURL(url)
	}
}

// Video files stay in this browser's own storage until cloud video storage is turned on.
const DB = 'nilroster-portfolio-media'
const STORE = 'videos'

function openDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		if (typeof indexedDB === 'undefined') return reject(new Error('This browser cannot keep videos.'))
		const req = indexedDB.open(DB, 1)
		req.onupgradeneeded = () => req.result.createObjectStore(STORE)
		req.onsuccess = () => resolve(req.result)
		req.onerror = () => reject(req.error)
	})
}

export async function saveDeviceVideo(file: File): Promise<string> {
	if (!/^video\//i.test(file.type)) throw new Error('That file is not a video.')
	if (file.size > MAX_DEVICE_VIDEO_BYTES) throw new Error('That video is over 200 MB. Trim it or post a link instead.')
	const id = newPostId()
	const db = await openDb()
	await new Promise<void>((resolve, reject) => {
		const tx = db.transaction(STORE, 'readwrite')
		tx.objectStore(STORE).put(file, id)
		tx.oncomplete = () => resolve()
		tx.onerror = () => reject(tx.error)
	})
	return `device:${id}`
}

export async function loadDeviceVideo(src: string): Promise<Blob | undefined> {
	if (!isDeviceVideo(src)) return undefined
	try {
		const db = await openDb()
		return await new Promise<Blob | undefined>((resolve, reject) => {
			const req = db.transaction(STORE).objectStore(STORE).get(src.slice(7))
			req.onsuccess = () => resolve(req.result as Blob | undefined)
			req.onerror = () => reject(req.error)
		})
	} catch {
		return undefined
	}
}

export async function deleteDeviceVideo(src: string): Promise<void> {
	if (!isDeviceVideo(src)) return
	try {
		const db = await openDb()
		db.transaction(STORE, 'readwrite').objectStore(STORE).delete(src.slice(7))
	} catch {
		/* nothing to remove */
	}
}
