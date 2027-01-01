/**
 * A post saved to cloud storage keeps `cloud:<user id>/<file>` as its source.
 * Only the athlete's own folder is allowed, and file names are plain.
 */
const CLOUD_RE = /^cloud:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9_-]{4,64}\.(?:jpg|png|webp|mp4|mov|webm))$/

export function cloudPathOf(src: unknown): string | undefined {
	return typeof src === 'string' ? CLOUD_RE.exec(src)?.[1] : undefined
}

export function isCloudMedia(src: unknown): boolean {
	return Boolean(cloudPathOf(src))
}

export function cloudSrc(path: string): string {
	return `cloud:${path}`
}

/** True when a storage path sits in the given user's folder. */
export function pathBelongsTo(path: string, userId: string): boolean {
	return path.startsWith(`${userId}/`) && Boolean(cloudPathOf(cloudSrc(path)))
}
