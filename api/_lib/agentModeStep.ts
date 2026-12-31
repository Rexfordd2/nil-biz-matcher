import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createClient } from '@supabase/supabase-js'
import { bearerToken, supabaseAnonCredentials } from './athleteHouzeEnrollment.js'
import { createWorkersAiModel } from './agentModeModel.js'
import { agentModeServerEnabled, AGENT_MODE_RATE_LIMIT_PER_MINUTE } from '../../src/agentMode/config.js'
import { planAgentStep } from '../../src/agentMode/plan.js'
import { parseStepRequest } from '../../src/agentMode/schema.js'

/** Best-effort per-user limit. Each server instance keeps its own count. */
const recent = new Map<string, number[]>()

export function allowStep(userId: string, now: number = Date.now()): boolean {
	const windowStart = now - 60_000
	const times = (recent.get(userId) ?? []).filter(t => t > windowStart)
	if (times.length >= AGENT_MODE_RATE_LIMIT_PER_MINUTE) {
		recent.set(userId, times)
		return false
	}
	times.push(now)
	recent.set(userId, times)
	if (recent.size > 5000) recent.clear()
	return true
}

type VerifyUser = (token: string) => Promise<string | null>

async function verifyWithSupabase(token: string): Promise<string | null> {
	const creds = supabaseAnonCredentials()
	if (!creds) return null
	const client = createClient(creds.url, creds.key, { auth: { persistSession: false, autoRefreshToken: false } })
	const { data, error } = await client.auth.getUser(token)
	return error || !data.user ? null : data.user.id
}

/**
 * Plans one Agent mode step. The browser sends the goal, what happened so far
 * and a description of the current page; the server answers with one vetted
 * action. Nothing here reads or changes the athlete's data: the browser
 * carries the step out on the page they are looking at, asks before anything
 * that saves, and leaves sending, signing and submitting to them.
 */
export function createStepHandler(deps: { verifyUser?: VerifyUser; env?: Record<string, string | undefined> } = {}) {
	const verifyUser = deps.verifyUser ?? verifyWithSupabase
	return async function handler(req: VercelRequest, res: VercelResponse) {
		res.setHeader('Cache-Control', 'no-store')
		const env = deps.env ?? process.env
		if (!agentModeServerEnabled(env)) return res.status(404).json({ error: 'Not found' })
		// GET tells the browser that Agent mode is on, so it can show the button.
		if (req.method === 'GET') return res.status(200).json({ enabled: true })
		if (req.method !== 'POST') {
			res.setHeader('Allow', 'GET, POST')
			return res.status(405).json({ error: 'method_not_allowed' })
		}

		const token = bearerToken(req.headers.authorization)
		if (!token) return res.status(401).json({ error: 'Sign in to use Agent mode.' })
		let userId: string | null = null
		try {
			userId = await verifyUser(token)
		} catch {
			userId = null
		}
		if (!userId) return res.status(401).json({ error: 'Sign in to use Agent mode.' })

		let body: unknown = req.body
		if (typeof body === 'string') {
			try {
				body = JSON.parse(body)
			} catch {
				body = null
			}
		}
		const parsed = parseStepRequest(body)
		if (!parsed) return res.status(400).json({ error: 'Invalid request body' })

		if (!allowStep(userId)) {
			return res.status(429).json({ error: 'Agent mode is going too fast. Wait a moment and try again.' })
		}

		const step = await planAgentStep(parsed, createWorkersAiModel(env))
		return res.status(200).json({ step })
	}
}

