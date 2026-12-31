import { describe, expect, it } from 'vitest'
import { agentModeServerEnabled, switchIsOn } from '../config'

describe('Agent mode switches', () => {
	it('treats true in any case, with spaces or quotes, as on', () => {
		for (const value of ['true', 'TRUE', 'True', ' true ', '"true"', "'true'", 'true\n']) {
			expect(switchIsOn(value)).toBe(true)
		}
	})

	it('treats anything else as off', () => {
		for (const value of [undefined, null, '', 'false', '1', 'yes', 'on', 'truee', true]) {
			expect(switchIsOn(value)).toBe(false)
		}
	})

	it('reads the server switch from AGENT_MODE_ENABLED', () => {
		expect(agentModeServerEnabled({ AGENT_MODE_ENABLED: 'True' })).toBe(true)
		expect(agentModeServerEnabled({})).toBe(false)
	})
})
