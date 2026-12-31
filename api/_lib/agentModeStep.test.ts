import { describe, expect, it } from 'vitest'
import { createWorkersAiModel, workersAiConfig } from './agentModeModel'
import { allowStep, createStepHandler } from './agentModeStep'

function fakeRes() {
	const res: any = { statusCode: 0, body: undefined, headers: {} as Record<string, unknown> }
	res.setHeader = (k: string, v: unknown) => (res.headers[k] = v)
	res.status = (code: number) => ((res.statusCode = code), res)
	res.json = (body: unknown) => ((res.body = body), res)
	return res
}

const body = {
	goal: 'Open my deals',
	snapshot: { path: '/app/today', title: 'NIL Roster', headings: [], elements: [] },
	history: [],
	stepIndex: 0,
}

const on = { AGENT_MODE_ENABLED: 'true' }

describe('POST /api/agent-mode/step', () => {
	it('answers 404 while the server switch is off', async () => {
		const res = fakeRes()
		await createStepHandler({ env: {}, verifyUser: async () => 'u1' })({ method: 'POST', headers: {}, body } as any, res)
		expect(res.statusCode).toBe(404)
	})

	it('needs a signed-in user', async () => {
		const res = fakeRes()
		await createStepHandler({ env: on, verifyUser: async () => null })(
			{ method: 'POST', headers: { authorization: 'Bearer bad' }, body } as any,
			res,
		)
		expect(res.statusCode).toBe(401)
		const none = fakeRes()
		await createStepHandler({ env: on, verifyUser: async () => 'u1' })({ method: 'POST', headers: {}, body } as any, none)
		expect(none.statusCode).toBe(401)
	})

	it('rejects bad bodies and other methods', async () => {
		const handler = createStepHandler({ env: on, verifyUser: async () => 'u2' })
		const bad = fakeRes()
		await handler({ method: 'POST', headers: { authorization: 'Bearer t' }, body: { goal: '' } } as any, bad)
		expect(bad.statusCode).toBe(400)
		const put = fakeRes()
		await handler({ method: 'PUT', headers: {} } as any, put)
		expect(put.statusCode).toBe(405)
	})

	it('answers GET with enabled only while the server switch is on', async () => {
		const get = fakeRes()
		await createStepHandler({ env: on, verifyUser: async () => null })({ method: 'GET', headers: {} } as any, get)
		expect(get.statusCode).toBe(200)
		expect(get.body).toEqual({ enabled: true })
		const off = fakeRes()
		await createStepHandler({ env: {}, verifyUser: async () => null })({ method: 'GET', headers: {} } as any, off)
		expect(off.statusCode).toBe(404)
	})

	it('plans on the test model when no Cloudflare keys are set', async () => {
		const res = fakeRes()
		await createStepHandler({ env: on, verifyUser: async () => 'u3' })(
			{ method: 'POST', headers: { authorization: 'Bearer t' }, body: JSON.stringify(body) } as any,
			res,
		)
		expect(res.statusCode).toBe(200)
		expect(res.body.step.action.message).toMatch(/test model/)
		expect(res.headers['Cache-Control']).toBe('no-store')
	})

	it('limits each user to 30 steps a minute', () => {
		const now = 1_000_000
		for (let i = 0; i < 30; i += 1) expect(allowStep('rate-user', now)).toBe(true)
		expect(allowStep('rate-user', now)).toBe(false)
		expect(allowStep('rate-user', now + 61_000)).toBe(true)
	})
})

describe('Workers AI model', () => {
	const env = { CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_AI_TOKEN: 'tok' }

	it('is off without both keys or with a bad model id', () => {
		expect(workersAiConfig({})).toBeNull()
		expect(workersAiConfig({ CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32) })).toBeNull()
		expect(workersAiConfig({ ...env, CLOUDFLARE_ACCOUNT_ID: '../x' })).toBeNull()
		expect(workersAiConfig({ ...env, AGENT_MODE_MODEL: 'https://evil' })).toBeNull()
		expect(workersAiConfig(env)?.model).toBe('@cf/meta/llama-3.3-70b-instruct-fp8-fast')
	})

	it('also takes the token as CLOUDFLARE_API_TOKEN', () => {
		expect(workersAiConfig({ CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_API_TOKEN: 'tok' })).not.toBeNull()
	})

	it('calls the Workers AI run endpoint and returns the response', async () => {
		let seen: { url: string; init: any } | null = null
		const model = createWorkersAiModel(env, async (url, init) => {
			seen = { url, init }
			return { ok: true, json: async () => ({ success: true, result: { response: { kind: 'done', explanation: 'ok' } } }) }
		})
		expect(await model!('hello')).toEqual({ kind: 'done', explanation: 'ok' })
		expect(seen!.url).toBe(`https://api.cloudflare.com/client/v4/accounts/${'a'.repeat(32)}/ai/run/@cf/meta/llama-3.3-70b-instruct-fp8-fast`)
		expect(seen!.init.headers.Authorization).toBe('Bearer tok')
	})

	it('returns null on errors instead of throwing', async () => {
		const failing = createWorkersAiModel(env, async () => ({ ok: false, json: async () => ({}) }))
		expect(await failing!('x')).toBeNull()
		const throwing = createWorkersAiModel(env, async () => {
			throw new Error('down')
		})
		expect(await throwing!('x')).toBeNull()
	})
})
