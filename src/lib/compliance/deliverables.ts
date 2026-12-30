import type { DealLogEntry, DeliverableItem } from '../../types'
import { isIsoDate } from './dates'

function toItem(value: unknown): DeliverableItem | null {
	if (typeof value === 'string') return { description: value }
	if (!value || typeof value !== 'object' || Array.isArray(value)) return null
	const v = value as Record<string, unknown>
	const description = typeof v.description === 'string' ? v.description : typeof v.text === 'string' ? v.text : ''
	const item: DeliverableItem = { description }
	if (isIsoDate(v.doneOn)) item.doneOn = v.doneOn
	if (typeof v.proofUrl === 'string' && v.proofUrl.trim()) item.proofUrl = v.proofUrl
	if (typeof v.adDisclosureUsed === 'boolean') item.adDisclosureUsed = v.adDisclosureUsed
	return item
}

/** Reads either shape into a list of items: a list of strings, or a list of item objects (or a mix). */
export function normalizeDeliverableList(value: unknown): DeliverableItem[] {
	if (!Array.isArray(value)) return []
	const out: DeliverableItem[] = []
	for (const v of value) {
		const item = toItem(v)
		if (item) out.push(item)
	}
	return out
}

/**
 * The deal's deliverables in the richer shape. `deliverableItems` wins; older records that only
 * have `deliverables: string[]` are migrated in memory, nothing is written until the user edits.
 */
export function getDeliverableItems(deal: Pick<DealLogEntry, 'deliverables' | 'deliverableItems'>): DeliverableItem[] {
	if (Array.isArray(deal.deliverableItems)) return normalizeDeliverableList(deal.deliverableItems)
	return normalizeDeliverableList(deal.deliverables)
}

/** Writes both shapes so older readers keep seeing plain descriptions. */
export function withDeliverableItems<T extends DealLogEntry>(deal: T, items: DeliverableItem[]): T {
	return { ...deal, deliverableItems: items, deliverables: items.map(i => i.description) }
}

export type ProofSummary = { total: number; done: number; withProof: number; adLabelMissing: number }

export function summarizeProof(items: DeliverableItem[]): ProofSummary {
	let done = 0
	let withProof = 0
	let adLabelMissing = 0
	for (const i of items) {
		if (i.doneOn) done += 1
		if (i.proofUrl) withProof += 1
		if (i.doneOn && !i.adDisclosureUsed) adLabelMissing += 1
	}
	return { total: items.length, done, withProof, adLabelMissing }
}

/** Only http(s) links are shown as clickable, so a pasted javascript: link can never run. */
export function safeProofHref(url: string | undefined): string | undefined {
	if (!url) return undefined
	const trimmed = url.trim()
	return /^https?:\/\//i.test(trimmed) ? trimmed : undefined
}
