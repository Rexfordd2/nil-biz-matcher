import { describe, expect, it } from 'vitest'
import { getDeliverableItems, safeProofHref, summarizeProof, withDeliverableItems } from '../deliverables'
import { readReviewStatus, summarizeSelfCheck } from '../selfCheck'
import { deal } from './fixtures'

describe('proof of delivery', () => {
	it('reads the old string list as items without changing the record', () => {
		const old = deal({ deliverables: ['2 posts', '1 appearance'] })
		expect(getDeliverableItems(old)).toEqual([{ description: '2 posts' }, { description: '1 appearance' }])
		expect(old.deliverableItems).toBeUndefined()
	})

	it('prefers deliverableItems and writes both shapes', () => {
		const next = withDeliverableItems(deal({ deliverables: ['old'] }), [
			{ description: 'Post', doneOn: '2026-12-20', proofUrl: 'https://example.com/p/1', adDisclosureUsed: true },
		])
		expect(next.deliverables).toEqual(['Post'])
		expect(getDeliverableItems(next)[0].proofUrl).toBe('https://example.com/p/1')
	})

	it('reads object-shaped deliverables too', () => {
		const mixed = deal({ deliverables: ['a', { description: 'b', doneOn: '2026-12-01' }] as unknown as string[] })
		expect(getDeliverableItems(mixed)).toEqual([{ description: 'a' }, { description: 'b', doneOn: '2026-12-01' }])
	})

	it('summarizes proof and missing ad labels', () => {
		expect(
			summarizeProof([
				{ description: 'a', doneOn: '2026-12-01', proofUrl: 'https://x.test', adDisclosureUsed: true },
				{ description: 'b', doneOn: '2026-12-02' },
				{ description: 'c' },
			])
		).toEqual({ total: 3, done: 2, withProof: 1, adLabelMissing: 1 })
	})

	it('only links http(s) proof', () => {
		expect(safeProofHref('https://instagram.com/p/1')).toBe('https://instagram.com/p/1')
		expect(safeProofHref('javascript:alert(1)')).toBeUndefined()
		expect(safeProofHref(undefined)).toBeUndefined()
	})
})

describe('deal self-check', () => {
	it('warns on answers that need a closer look, including associated parties', () => {
		const s = summarizeSelfCheck({ businessPurpose: 'yes', marketRatePay: 'unsure', associatedParty: 'yes', tiedToEnrollment: 'no', schoolMarksPermission: 'na' })
		expect(s.answered).toBe(5)
		expect(s.associatedParty).toBe(true)
		expect(s.warnings.map(w => w.key)).toEqual(['marketRatePay', 'associatedParty'])
	})

	it('ignores junk and defaults the review status', () => {
		expect(summarizeSelfCheck({ businessPurpose: 'maybe' }).answered).toBe(0)
		expect(summarizeSelfCheck(null).warnings).toEqual([])
		expect(readReviewStatus('cleared')).toBe('cleared')
		expect(readReviewStatus('bogus')).toBe('not_submitted')
	})
})
