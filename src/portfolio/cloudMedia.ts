import { supabase } from '../lib/supabaseClient'
import { cloudPathOf, cloudSrc } from './cloudPath'
import { newPostId } from './media'

export const CLOUD_BUCKET = 'portfolio-media'
/** The Supabase free plan's limit for one file. */
export const MAX_CLOUD_FILE_BYTES = 50 * 1024 * 1024

const VIDEO_TYPES: Record<string, string> = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' }

/** Cloud storage is off until the VITE_ENABLE_CLOUD_MEDIA switch is on and Supabase is set up. */
export function cloudMediaEnabled(): boolean {
	return import.meta.env.VITE_ENABLE_CLOUD_MEDIA === 'true' && Boolean(supabase)
}

async function currentUserId(): Promise<string | null> {
	if (!supabase) return null
	const { data } = await supabase.auth.getUser()
	return data.user?.id || null
}

function dataUrlToBlob(dataUrl: string): Blob {
	const [head, body] = dataUrl.split(',', 2)
	const type = /data:([^;]+)/.exec(head || '')?.[1] || 'image/jpeg'
	const bin = atob(body || '')
	const bytes = new Uint8Array(bin.length)
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
	return new Blob([bytes], { type })
}

/** Uploads a photo that was already resized on the device. Returns the post source. */
export async function uploadCloudPhoto(resizedDataUrl: string): Promise<string> {
	const uid = await currentUserId()
	if (!supabase || !uid) throw new Error('Sign in to save photos to the cloud.')
	const blob = dataUrlToBlob(resizedDataUrl)
	const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg'
	const path = `${uid}/${newPostId()}.${ext}`
	const { error } = await supabase.storage.from(CLOUD_BUCKET).upload(path, blob, { contentType: blob.type, upsert: false })
	if (error) throw new Error("That photo couldn't be saved to the cloud. Try again.")
	return cloudSrc(path)
}

/** Uploads a video file of 50 MB or less. Returns the post source. */
export async function uploadCloudVideo(file: File): Promise<string> {
	const ext = VIDEO_TYPES[file.type]
	if (!ext) throw new Error('Use an MP4, MOV or WebM video.')
	if (file.size > MAX_CLOUD_FILE_BYTES) throw new Error('Cloud videos can be up to 50 MB. Trim the clip, or paste a YouTube or Hudl link.')
	const uid = await currentUserId()
	if (!supabase || !uid) throw new Error('Sign in to save videos to the cloud.')
	const path = `${uid}/${newPostId()}.${ext}`
	const { error } = await supabase.storage.from(CLOUD_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
	if (error) throw new Error("That video couldn't be saved to the cloud. Try again.")
	return cloudSrc(path)
}

export async function deleteCloudMedia(src: string): Promise<void> {
	const path = cloudPathOf(src)
	if (!supabase || !path) return
	await supabase.storage.from(CLOUD_BUCKET).remove([path])
}

/** Signed links, good for one hour, for the athlete's own preview. */
export async function signCloudMedia(paths: string[]): Promise<Record<string, string>> {
	const unique = Array.from(new Set(paths)).slice(0, 48)
	if (!supabase || unique.length === 0) return {}
	const { data, error } = await supabase.storage.from(CLOUD_BUCKET).createSignedUrls(unique, 3600)
	if (error || !data) return {}
	const out: Record<string, string> = {}
	for (const row of data) if (row.path && row.signedUrl) out[row.path] = row.signedUrl
	return out
}
