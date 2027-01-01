import type { AtlasEntity } from './types'

function hash(s: string): number {
	let h = 2166136261
	for (let i = 0; i < s.length; i++) {
		h ^= s.charCodeAt(i)
		h = Math.imul(h, 16777619)
	}
	return h >>> 0
}

export function monogram(name: string): string {
	const words = name
		.replace(/[^\p{L}\p{N}\s]/gu, ' ')
		.split(/\s+/)
		.filter(w => w && !/^(the|of|and|university|college)$/i.test(w))
	const letters = words.slice(0, 2).map(w => w[0]!.toUpperCase())
	return letters.join('') || name.slice(0, 1).toUpperCase() || '·'
}

/**
 * Cover art for an entry without a picture: a warm gradient whose hue comes
 * from the name, so each place keeps the same look every time.
 */
export function coverGradient(entity: Pick<AtlasEntity, 'name' | 'kind'>): string {
	const h = hash(entity.name)
	const hue = entity.kind === 'school' ? 200 + (h % 50) : 20 + (h % 40)
	const hue2 = (hue + 25 + (h % 30)) % 360
	const angle = 120 + (h % 90)
	return `linear-gradient(${angle}deg, hsl(${hue} 42% 24%) 0%, hsl(${hue2} 38% 38%) 55%, hsl(${(hue2 + 20) % 360} 35% 52%) 100%)`
}

export function accentFor(entity: Pick<AtlasEntity, 'kind'>): string {
	return entity.kind === 'school' ? '#0E2347' : '#8A6A3B'
}

/** Accepts only a #rgb or #rrggbb color. */
export function safeColor(c: string | undefined): string | undefined {
	return c && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c) ? c : undefined
}
