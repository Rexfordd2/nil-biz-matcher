import { describe, expect, it } from 'vitest'
import { APP_ROUTES } from '../../routes/appRoutes'
import { agentAreas, goalIdeasForPath, tourIndexForPath, tourStops } from '../guide'

describe('Agent mode guide', () => {
	it('only uses real app routes, and the tour skips Settings and unfinished areas', () => {
		const paths = new Set(APP_ROUTES.map(r => r.path))
		for (const area of agentAreas()) expect(paths.has(area.path)).toBe(true)
		const stops = tourStops().map(s => s.path)
		expect(stops[0]).toBe('/app/today')
		expect(stops).toContain('/app/opportunities/deals')
		expect(stops).toContain('/app/recruiting/search')
		expect(stops).not.toContain('/app/settings')
		expect(stops).not.toContain('/app/network')
		for (const path of ['/app/recruiting/desk', '/app/learn/agent-check', '/app/learn/state-rules', '/app/learn/family-brief']) {
			expect(stops).toContain(path)
		}
	})

	it('gives up to three ideas for the page, falling back to Today', () => {
		expect(goalIdeasForPath('/app/opportunities/deals')).toContain('Show my deals')
		expect(goalIdeasForPath('/app/somewhere-new')).toEqual(goalIdeasForPath('/app/today'))
		expect(goalIdeasForPath('/app/today').length).toBeLessThanOrEqual(3)
	})

	it('finds the tour stop for the current page', () => {
		const stops = tourStops()
		expect(stops[tourIndexForPath('/app/recruiting/board', stops)]?.path).toBe('/app/recruiting/board')
		expect(tourIndexForPath('/app/settings', stops)).toBe(-1)
	})
})
