import { load, save } from '../utils/storage'
import { buildRateCard, type RateInputs, type RateLine } from './rateCard'

export const RATE_CARD_KEY = 'nilroster.rateCard'

export type SavedRateCard = { inputs: RateInputs; includeInMediaKit: boolean; picked: string[] }

export const DEFAULT_RATE_INPUTS: RateInputs = { followers: {}, engagementPercent: 3, market: 'regional', level: 'high_school' }

export function loadRateCard(): SavedRateCard {
	const raw = load<Partial<SavedRateCard>>(RATE_CARD_KEY, {})
	return {
		inputs: { ...DEFAULT_RATE_INPUTS, ...(raw.inputs || {}), followers: { ...(raw.inputs?.followers || {}) } },
		includeInMediaKit: Boolean(raw.includeInMediaKit),
		picked: Array.isArray(raw.picked) ? raw.picked.filter(x => typeof x === 'string') : [],
	}
}

export function saveRateCard(next: SavedRateCard): void {
	save(RATE_CARD_KEY, next)
}

/** The lines the athlete chose to show on their media kit, or none. */
export function mediaKitRates(saved: SavedRateCard = loadRateCard()): RateLine[] {
	if (!saved.includeInMediaKit) return []
	const lines = buildRateCard(saved.inputs)
	return saved.picked.length ? lines.filter(l => saved.picked.includes(l.id)) : lines.slice(0, 5)
}
