import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import EntityDossier from '../EntityDossier'
import AtlasCard from '../AtlasCard'
import { SAMPLE_ATLAS } from '../../../atlas/sample'

describe('atlas screens render', () => {
	it('renders the viewer for a sample school', () => {
		const html = renderToStaticMarkup(createElement(EntityDossier, { entity: SAMPLE_ATLAS[6], onClose: () => {} }))
		expect(html).toContain('Oregon Ducks')
		expect(html).toContain('example to show the viewer')
	})
	it('renders a card', () => {
		const html = renderToStaticMarkup(createElement(AtlasCard, { entity: SAMPLE_ATLAS[0], onOpen: () => {} }))
		expect(html).toContain('Gatorade')
	})
})

import Atlas from '../Atlas'
import PortfolioStudio from '../../portfolio/PortfolioStudio'
import AthletePortfolio from '../../portfolio/AthletePortfolio'
import { buildPortfolioModel } from '../../../portfolio/model'
import { SAMPLE_PORTFOLIO_ATHLETE } from '../../../portfolio/sampleAthlete'

describe('atlas filters and studio', () => {
	it('offers both, businesses only and schools only, and who is paying', () => {
		const html = renderToStaticMarkup(<Atlas entities={[]} sampleOnly />)
		expect(html).toContain('Both ')
		expect(html).toContain('Businesses only')
		expect(html).toContain('Schools only')
		expect(html).toContain('Who&#x27;s paying')
		expect(html).toContain('Booster clubs')
		expect(html).toContain('Find more sponsors')
	})

	it('renders the studio and each design', () => {
		expect(renderToStaticMarkup(<PortfolioStudio value={{}} onChange={() => {}} demo />)).toContain('Brand studio')
		for (const design of ['primetime', 'frontpage', 'mixtape', 'letterman', 'voltage']) {
			const m = buildPortfolioModel({ ...SAMPLE_PORTFOLIO_ATHLETE, portfolio: { ...SAMPLE_PORTFOLIO_ATHLETE.portfolio, design } }, { minorsMode: false, sample: true })
			const html = renderToStaticMarkup(<AthletePortfolio model={m} />)
			expect(html).toContain(`data-design="${design}"`)
			expect(html).toContain('Posts')
		}
	})
})

