export type AtlasKind = 'business' | 'school'

/** Who is behind a listing. Everything that isn't a school counts as a business or sponsor. */
export type AtlasOrgType =
	| 'brand'
	| 'local-business'
	| 'nonprofit'
	| 'booster'
	| 'alumni'
	| 'collective'
	| 'agency'
	| 'event'
	| 'open-call'
	| 'school'

export type AtlasSocialPlatform = 'instagram' | 'tiktok' | 'x' | 'youtube' | 'facebook' | 'linkedin' | 'threads' | 'other'

export type AtlasSocial = {
	platform: AtlasSocialPlatform
	url?: string
	handle?: string
}

export type AtlasTone = 'positive' | 'neutral' | 'caution'

export type AtlasSignal = { label: string; tone: AtlasTone }

/** One business or school, shaped for the map, the gallery and the viewer. */
export type AtlasEntity = {
	id: string
	kind: AtlasKind
	name: string
	/** Short line under the name: category, level or conference. */
	subtitle?: string
	category?: string
	/** Who is behind it: brand, local business, nonprofit, booster club, alumni group, collective and so on. */
	orgType?: AtlasOrgType
	/** Kinds of NIL deals this kind of group usually pays for. */
	dealTypes?: string[]
	level?: string
	place?: string
	lat?: number
	lng?: number
	website?: string
	socials: AtlasSocial[]
	logoUrl?: string
	photoUrl?: string
	description?: string
	rating?: number
	reviewCount?: number
	/** Fit label from NIL Roster's own matching, when there is one. */
	fitLabel?: string
	fitTone?: AtlasTone
	signals: AtlasSignal[]
	source: 'saved' | 'recruiting' | 'program' | 'sample'
	/** Status from the athlete's own tracking, such as Pending or Shortlisted. */
	status?: string
}

export type AtlasPreviewPost = { title: string; url: string; date?: string; image?: string }

export type AtlasPreview = {
	finalUrl: string
	siteName?: string
	title?: string
	description?: string
	image?: string
	icon?: string
	themeColor?: string
	socials: AtlasSocial[]
	posts: AtlasPreviewPost[]
	feedUrl?: string
	embeddable: boolean
}
