/**
 * A starting price range for common NIL deals, worked out in the open so the athlete,
 * a parent or a manager can see every number that went in. It is a place to start a
 * conversation, never a quote: real offers, the school's rules and the market decide.
 */

export type Platform = 'instagram' | 'tiktok' | 'youtube' | 'x' | 'other'
export type Market = 'local' | 'regional' | 'national'
export type Level = 'youth' | 'high_school' | 'college' | 'pro'

export type RateInputs = {
	followers: Partial<Record<Platform, number>>
	/** Average likes, comments and shares per post, divided by followers, as a percent. */
	engagementPercent: number
	market: Market
	level: Level
}

export type RateLine = { id: string; label: string; unit: string; low: number; high: number; how: string }

export const PLATFORM_LABEL: Record<Platform, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', x: 'X', other: 'Other' }

/** Dollars per 1,000 followers for one sponsored post, low and high. */
export const PER_THOUSAND: Record<Platform, [number, number]> = {
	instagram: [5, 15],
	tiktok: [3, 10],
	youtube: [15, 30],
	x: [2, 6],
	other: [2, 8],
}

export const MARKET_FACTOR: Record<Market, number> = { local: 0.8, regional: 1, national: 1.3 }

/** Hourly appearance pay by level, before the market factor. */
export const APPEARANCE_HOURLY: Record<Level, [number, number]> = {
	youth: [25, 75],
	high_school: [50, 150],
	college: [100, 400],
	pro: [500, 2500],
}

export function engagementFactor(percent: number): number {
	if (!Number.isFinite(percent) || percent <= 0) return 0.8
	if (percent < 1) return 0.7
	if (percent < 3) return 1
	if (percent < 6) return 1.25
	return 1.5
}

/** Rounds to a friendly number: $5 under $100, $25 under $1,000, then $50. */
export function friendly(n: number): number {
	const step = n < 100 ? 5 : n < 1000 ? 25 : 50
	return Math.max(step, Math.round(n / step) * step)
}

export function totalFollowers(f: RateInputs['followers']): number {
	return Object.values(f).reduce<number>((t, n) => t + (typeof n === 'number' && n > 0 ? n : 0), 0)
}

export function buildRateCard(input: RateInputs): RateLine[] {
	const m = MARKET_FACTOR[input.market] ?? 1
	const e = engagementFactor(input.engagementPercent)
	const lines: RateLine[] = []
	let bestPost: [number, number] = [0, 0]
	for (const p of Object.keys(PLATFORM_LABEL) as Platform[]) {
		const f = input.followers[p]
		if (!f || f <= 0) continue
		const [lo, hi] = PER_THOUSAND[p]
		const low = friendly(Math.max(25, (f / 1000) * lo * e * m))
		const high = friendly(Math.max(low + 25, (f / 1000) * hi * e * m))
		if (high > bestPost[1]) bestPost = [low, high]
		lines.push({
			id: `post_${p}`,
			label: `${PLATFORM_LABEL[p]} post`,
			unit: 'per post',
			low,
			high,
			how: `${f.toLocaleString('en-US')} followers × $${lo} to $${hi} per 1,000 × ${e} for engagement × ${m} for a ${input.market} market`,
		})
	}
	if (bestPost[1] > 0) {
		lines.push({ id: 'story_set', label: 'Story set (3 frames)', unit: 'per set', low: friendly(bestPost[0] * 0.4), high: friendly(bestPost[1] * 0.5), how: 'About half of your best post price' })
		lines.push({
			id: 'ambassador',
			label: 'Monthly ambassador',
			unit: 'per month',
			low: friendly(bestPost[0] * 3 * 0.85),
			high: friendly(bestPost[1] * 3 * 0.85 + APPEARANCE_HOURLY[input.level][1] * m),
			how: 'Three posts a month with a 15% bundle discount, plus up to one appearance hour',
		})
	}
	const [alo, ahi] = APPEARANCE_HOURLY[input.level]
	lines.push({ id: 'appearance', label: 'Appearance', unit: 'per hour', low: friendly(alo * m), high: friendly(ahi * m), how: `Typical hourly range for your level × ${m} for the market` })
	lines.push({ id: 'autographs', label: 'Autograph signing', unit: 'per hour', low: friendly(alo * m * 0.8), high: friendly(ahi * m), how: 'Close to an appearance hour' })
	lines.push({ id: 'camp', label: 'Camp or clinic', unit: 'per session', low: friendly(alo * m * 2), high: friendly(ahi * m * 3), how: 'Two to three appearance hours, with planning time' })
	lines.push({ id: 'content', label: 'Content for the brand to post (no posting by you)', unit: 'per video', low: friendly(150 * m), high: friendly(600 * m), how: 'Made-for-the-brand video; priced on the work, not followers' })
	lines.push({ id: 'speaking', label: 'Speaking', unit: 'per talk', low: friendly(alo * m * 1.5), high: friendly(ahi * m * 2.5), how: 'A short talk with preparation' })
	return lines
}

/** A one-line reminder of what the numbers are. */
export const RATE_CARD_NOTE =
	'These are starting ranges worked out from your numbers, not quotes. Real offers, your school or state rules, and what the brand is asking for decide the final price. Product-only deals still count as income at their fair value.'
