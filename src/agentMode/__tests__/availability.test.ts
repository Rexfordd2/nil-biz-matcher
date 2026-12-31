import { describe, expect, it, vi } from 'vitest'
import { agentModeAvailable } from '../availability'

const reply = (status: number, body: unknown) =>
	vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))

describe('agentModeAvailable', () => {
	it('is on when the build switch is on, without asking the server', async () => {
		const f = reply(404, {})
		expect(await agentModeAvailable({ VITE_AGENT_MODE_ENABLED: 'true' }, f as any)).toBe(true)
		expect(f).not.toHaveBeenCalled()
	})

	it('falls back to the server switch', async () => {
		expect(await agentModeAvailable({}, reply(200, { enabled: true }) as any)).toBe(true)
		expect(await agentModeAvailable({}, reply(404, { error: 'Not found' }) as any)).toBe(false)
		expect(await agentModeAvailable({}, reply(200, { enabled: 'yes' }) as any)).toBe(false)
	})

	it('stays off when the server cannot be reached', async () => {
		const f = vi.fn(async () => {
			throw new Error('offline')
		})
		expect(await agentModeAvailable({}, f as any)).toBe(false)
	})
})
