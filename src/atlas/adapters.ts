import type { Business, FitRating } from '../types'
import type { CollegeProgram, ProgramLevel } from '../recruiting/programTypes'
import type { RecruitingV2Contact } from '../recruiting/v2/types'
import type { AtlasEntity, AtlasSignal, AtlasTone } from './types'
import { mergeSocials, parseSocial, safeHref } from './links'
import { inferOrgType } from './orgTypes'

const FIT_TONE: Record<FitRating, AtlasTone> = {
	'PERFECT FIT': 'positive',
	'GOOD FIT': 'positive',
	'STRETCH FIT': 'neutral',
	'POOR FIT': 'caution',
}

const FIT_LABEL: Record<FitRating, string> = {
	'PERFECT FIT': 'Perfect fit',
	'GOOD FIT': 'Good fit',
	'STRETCH FIT': 'Stretch fit',
	'POOR FIT': 'Poor fit',
}

const LEVEL_LABEL: Record<string, string> = {
	LOCAL: 'Local',
	REGIONAL: 'Regional',
	NATIONAL: 'National',
}

export const PROGRAM_LEVEL_LABEL: Record<ProgramLevel, string> = {
	NCAA_D1: 'NCAA D1',
	NCAA_D2: 'NCAA D2',
	NCAA_D3: 'NCAA D3',
	NAIA: 'NAIA',
	JUCO: 'JUCO',
	SEMI_PRO: 'Semi-pro',
	OTHER: 'Program',
}

function finite(n: unknown): number | undefined {
	return typeof n === 'number' && Number.isFinite(n) ? n : undefined
}

function validLatLng(lat?: number, lng?: number): { lat?: number; lng?: number } {
	if (lat === undefined || lng === undefined) return {}
	if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return {}
	if (lat === 0 && lng === 0) return {}
	return { lat, lng }
}

function cap(list: string[] | undefined, n: number): string[] {
	return (list || []).map(s => String(s).trim()).filter(Boolean).slice(0, n)
}

/** A saved business from Discover, with NIL Roster's own fit read. */
export function fromBusiness(b: Business): AtlasEntity {
	const socials = mergeSocials(
		(b.socialHandles || []).map(h => parseSocial(h.url || h.handle, h.platform)).filter(Boolean) as AtlasEntity['socials'],
		(b.socialLinks || []).map(l => parseSocial(l)).filter(Boolean) as AtlasEntity['socials'],
	)
	const signals: AtlasSignal[] = []
	if (b.match) {
		for (const p of cap(b.match.pros, 3)) signals.push({ label: p, tone: 'positive' })
		for (const c of cap(b.match.cons, 2)) signals.push({ label: c, tone: 'caution' })
	}
	if (b.analysis) {
		for (const need of cap(b.analysis.marketingNeeds, 2)) signals.push({ label: `Looking for: ${need}`, tone: 'neutral' })
	}
	const level = b.level ? LEVEL_LABEL[b.level] : undefined
	return {
		id: `biz:${b.id}`,
		kind: 'business',
		name: b.name,
		subtitle: [b.category, level].filter(Boolean).join(' · ') || undefined,
		category: b.category || undefined,
		orgType: inferOrgType({ kind: 'business', category: b.category, name: b.name, level }),
		level,
		place: b.location || undefined,
		...validLatLng(finite(b.coordinates?.latitude), finite(b.coordinates?.longitude)),
		website: safeHref(b.website || b.url),
		socials,
		logoUrl: safeHref(b.logoUrl),
		description: b.analysis?.intentMission || b.description || undefined,
		rating: finite(b.rating),
		reviewCount: finite(b.reviewCount),
		fitLabel: b.match ? `${FIT_LABEL[b.match.rating] ?? b.match.rating} · ${Math.round(b.match.score)}` : undefined,
		fitTone: b.match ? FIT_TONE[b.match.rating] ?? 'neutral' : undefined,
		signals,
		source: 'saved',
		status: b.status,
	}
}

/** A school or program the athlete saved in recruiting search. */
export function fromRecruitingContact(c: RecruitingV2Contact): AtlasEntity {
	const status = c.status === 'FollowUp' ? 'Follow up' : c.status
	return {
		id: `rec:${c.placeId}`,
		kind: 'school',
		name: c.place.name,
		subtitle: c.starred ? 'Starred school' : 'Saved school',
		category: 'Recruiting',
		orgType: 'school',
		place: c.place.formattedAddress || undefined,
		...validLatLng(finite(c.place.location?.lat), finite(c.place.location?.lng)),
		socials: [],
		signals: [{ label: `Your status: ${status}`, tone: 'neutral' }],
		source: 'recruiting',
		status,
	}
}

/** A program from NIL Roster's program list. */
export function fromProgram(p: CollegeProgram): AtlasEntity {
	const level = PROGRAM_LEVEL_LABEL[p.level] ?? 'Program'
	const place = [p.location?.city, p.location?.stateOrRegion].filter(Boolean).join(', ') || undefined
	const signals: AtlasSignal[] = []
	if (p.academic?.minGpaRange) signals.push({ label: `Typical GPA ${p.academic.minGpaRange}`, tone: 'neutral' })
	for (const tag of cap(p.playstyle?.playstyleTags, 2)) signals.push({ label: tag, tone: 'neutral' })
	return {
		id: `prog:${p.id}`,
		kind: 'school',
		name: p.name,
		subtitle: [p.sport, level, p.conference].filter(Boolean).join(' · '),
		category: p.sport,
		orgType: 'school',
		level,
		place,
		...validLatLng(finite(p.location?.latitude), finite(p.location?.longitude)),
		website: safeHref(p.teamSiteUrl || p.recruitingPageUrl),
		socials: mergeSocials((p.socialHandles || []).map(h => parseSocial(h)).filter(Boolean) as AtlasEntity['socials']),
		signals,
		source: 'program',
	}
}
