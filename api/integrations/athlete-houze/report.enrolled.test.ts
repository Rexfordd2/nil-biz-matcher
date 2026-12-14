import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VercelRequest, VercelResponse } from '@vercel/node'

const m = vi.hoisted(() => ({
	getUser: vi.fn(),
	maybeSingle: vi.fn(),
	from: vi.fn(),
	loadActiveEnrollment: vi.fn(),
	enqueue: vi.fn(),
	drain: vi.fn(),
}))

vi.mock('@supabase/supabase-js', () => ({
	createClient: vi.fn(() => {
		const query = { select: () => query, eq: () => query, maybeSingle: m.maybeSingle }
		m.from.mockReturnValue(query)
		return { auth: { getUser: m.getUser }, from: m.from }
	}),
}))

vi.mock('../../_lib/athleteHouzeEnrollment.js', async importOriginal => {
	const actual = await importOriginal<typeof import('../../_lib/athleteHouzeEnrollment.js')>()
	return {
		...actual,
		createUserClient: () => ({}),
		loadActiveEnrollment: (...args: unknown[]) => m.loadActiveEnrollment(...args),
		enqueueOwnedOpportunityDelivery: (...args: unknown[]) => m.enqueue(...args),
		drainDeliveryOutbox: (...args: unknown[]) => m.drain(...args),
	}
})

import handler from './report.js'

const KEYS = [
	'VITE_SUPABASE_URL',
	'VITE_SUPABASE_ANON_KEY',
	'ATHLETE_HOUZE_REPORT_URL',
	'ATHLETE_HOUZE_REPORT_HMAC_SECRET',
	'ATHLETE_HOUZE_REPORTING_MODE',
	'VERCEL_PROJECT_ID',
]
const realUser = { id: '00000000-0000-4000-8000-000000000009', app_metadata: {}, user_metadata: {} }

function call() {
	const res = {
		statusCode: 0,
		body: undefined as unknown,
		setHeader: () => res,
		status(code: number) {
			res.statusCode = code
			return res
		},
		json(body: unknown) {
			res.body = body
			return res
		},
	}
	const req = {
		method: 'POST',
		headers: { authorization: 'Bearer real-token' },
		body: { clientId: 'opportunity-real-0001' },
	} as unknown as VercelRequest
	return handler(req, res as unknown as VercelResponse).then(() => res)
}

describe('enrolled (real athlete) report path', () => {
	const saved: Record<string, string | undefined> = {}
	beforeEach(() => {
		for (const k of KEYS) saved[k] = process.env[k]
		process.env.VITE_SUPABASE_URL = 'https://synthetic.supabase.invalid'
		process.env.VITE_SUPABASE_ANON_KEY = 'synthetic-anon-key'
		process.env.ATHLETE_HOUZE_REPORT_URL = 'https://athletehouze.com/api/app-reports'
		process.env.ATHLETE_HOUZE_REPORT_HMAC_SECRET = 'test-secret-do-not-use-in-production'
		process.env.ATHLETE_HOUZE_REPORTING_MODE = 'enrolled'
		delete process.env.VERCEL_PROJECT_ID
		for (const fn of Object.values(m)) fn.mockReset()
		m.getUser.mockResolvedValue({ data: { user: realUser }, error: null })
	})
	afterEach(() => {
		for (const k of KEYS) {
			if (saved[k] === undefined) delete process.env[k]
			else process.env[k] = saved[k]
		}
	})

	it('refuses an athlete who has not linked, without reading the opportunity', async () => {
		m.loadActiveEnrollment.mockResolvedValue(null)
		const res = await call()
		expect(res.statusCode).toBe(403)
		expect(m.from).not.toHaveBeenCalled()
		expect(m.enqueue).not.toHaveBeenCalled()
	})

	it('queues and delivers a production update for a linked athlete', async () => {
		m.loadActiveEnrollment.mockResolvedValue({ user_id: realUser.id, status: 'linked' })
		m.maybeSingle.mockResolvedValue({
			data: {
				client_id: 'opportunity-real-0001',
				status: 'negotiating',
				category: 'local_brand_deal',
				updated_at: '2026-12-14T03:00:00.000Z',
				created_at: '2026-12-01T03:00:00.000Z',
			},
			error: null,
		})
		m.enqueue.mockResolvedValue({ eventIdentity: 'evt', sourceRevision: 'rev' })
		m.drain.mockResolvedValue({ delivered: 1, failed: 0 })
		const res = await call()
		expect(res.statusCode).toBe(202)
		expect(res.body).toMatchObject({ accepted: true, enrollmentKind: 'production', delivered: 1 })
		expect(m.enqueue.mock.calls[0][0].userId).toBe(realUser.id)
	})

	it('returns 404 when a linked athlete does not own the opportunity', async () => {
		m.loadActiveEnrollment.mockResolvedValue({ user_id: realUser.id, status: 'linked' })
		m.maybeSingle.mockResolvedValue({ data: null, error: null })
		const res = await call()
		expect(res.statusCode).toBe(404)
		expect(m.enqueue).not.toHaveBeenCalled()
	})
})
