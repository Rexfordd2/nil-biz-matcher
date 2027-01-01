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
