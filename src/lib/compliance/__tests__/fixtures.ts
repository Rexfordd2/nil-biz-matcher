import type { DealLogEntry } from '../../../types'

export function deal(overrides: Partial<DealLogEntry> = {}): DealLogEntry {
	return {
		id: 'deal-1',
		athleteId: 'ath-1',
		title: 'Coffee posts',
		dealType: 'brand_sponsorship',
		brandName: 'Bean Co',
		status: 'agreed',
		...overrides,
	}
}
