import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AthleteProfile, DealLogEntry } from '../../../types'
import { computeDisclosureStatuses } from '../../../lib/compliance/disclosure'
import ComplianceLogPanel from '../ComplianceLogPanel'
import DisclosurePanel from '../DisclosurePanel'
import SelfCheckPanel from '../SelfCheckPanel'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const TODAY = '2026-12-23'
const noop = () => {}

const athlete = { id: 'ath-1', name: 'Jordan Lee', school: 'State University', schoolLevel: 'College' } as AthleteProfile

const deals: DealLogEntry[] = [
	{
		id: 'a',
		athleteId: 'ath-1',
		title: 'Coffee posts',
		dealType: 'brand_sponsorship',
		brandName: 'Bean Co',
		status: 'agreed',
		valueEstimate: 800,
		agreedOn: '2026-12-21',
		payments: [{ date: '2026-12-22', amount: 800, currency: 'USD', incomeCategory: 'services' }],
	},
]

describe('Deals compliance kit UI', () => {
	it('shows the NIL Go status, due date and the rules-checked line', () => {
		const status = computeDisclosureStatuses(deals, TODAY).get('a')
		const html = renderToStaticMarkup(createElement(DisclosurePanel, { deal: deals[0], status, onChange: noop }))
		expect(html).toContain('Due in 5 days')
		expect(html).toContain('Dec 28, 2026')
		expect(html).toContain('Rules checked Dec 30, 2026. Confirm with your compliance office.')
		expect(html).toContain('not holidays')
	})

	it('warns about associated parties and mentions the right to appeal', () => {
		const html = renderToStaticMarkup(
			createElement(SelfCheckPanel, {
				deal: { ...deals[0], selfCheck: { associatedParty: 'yes' }, reviewStatus: 'not_cleared' },
				onChange: noop,
			})
		)
		expect(html).toContain('reviews deals with associated parties more closely')
		expect(html).toContain('can be appealed')
		expect(html).toContain('right to appeal')
	})

	it('renders the compliance log with both export buttons, the tax summary and a printable page', () => {
		const html = renderToStaticMarkup(createElement(ComplianceLogPanel, { athlete, deals, today: TODAY }))
		expect(html).toContain('Download CSV')
		expect(html).toContain('Print or save PDF')
		expect(html).toContain('Suggested set-aside')
		expect(html).toContain('$200') // 25% of $800
		expect(html).toContain('No US payer has paid you $2,000 or more in 2026 yet.') // 1099 line is $2,000 from 2026
		expect(html).toContain('Jan 15, 2027')
		expect(html).toContain('https://www.irs.gov/')
		expect(html).toContain('data-testid="compliance-log-print"')
		expect(html).toContain('Jordan Lee')
		expect(html).toContain('State University')
	})

	it('keeps the Deals screen wired to the kit and its existing contracts', () => {
		const src = fs.readFileSync(path.join(root, 'src/components/Deals.tsx'), 'utf8')
		expect(src).toContain('ComplianceLogPanel')
		expect(src).toContain('DisclosurePanel')
		expect(src).toContain('SelfCheckPanel')
		expect(src).toContain('reportedToSchool')
		expect(src).toContain('mutationsDisabled')
	})
})
