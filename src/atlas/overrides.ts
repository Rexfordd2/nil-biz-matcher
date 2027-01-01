import type { AtlasEntity, AtlasSocial } from './types'
import { mergeSocials, parseSocial, safeHref } from './links'

const KEY = 'nilroster.atlas.links.v1'

export type AtlasLinkOverride = { website?: string; socials?: string[] }

type Store = Record<string, AtlasLinkOverride>

function read(): Store {
	try {
		const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
		const parsed = raw ? JSON.parse(raw) : {}
		return parsed && typeof parsed === 'object' ? (parsed as Store) : {}
	} catch {
		return {}
	}
}

export function loadOverride(id: string): AtlasLinkOverride | undefined {
	return read()[id]
}

export function saveOverride(id: string, value: AtlasLinkOverride): void {
	const store = read()
	const website = safeHref(value.website)
	const socials = (value.socials || []).map(s => s.trim()).filter(Boolean).slice(0, 8)
	if (!website && socials.length === 0) delete store[id]
	else store[id] = { website, socials }
	try {
		localStorage.setItem(KEY, JSON.stringify(store))
	} catch {
		/* storage full or blocked: keep working without saving */
	}
}

/** Adds the athlete's own links to an entry. Their links come first. */
export function applyOverride(entity: AtlasEntity, o: AtlasLinkOverride | undefined): AtlasEntity {
	if (!o) return entity
	const extra = (o.socials || []).map(s => parseSocial(s)).filter(Boolean) as AtlasSocial[]
	return {
		...entity,
		website: safeHref(o.website) || entity.website,
		socials: mergeSocials(extra, entity.socials),
	}
}
