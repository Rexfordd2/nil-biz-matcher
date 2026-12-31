import type { AgentModel } from '../../src/agentMode/plan.js'
import { AGENT_ACTION_JSON_SCHEMA } from '../../src/agentMode/schema.js'

/**
 * Agent mode's model: Cloudflare Workers AI, called over its REST API with
 * plain fetch (no new packages). Set on the Vercel project:
 *
 * - CLOUDFLARE_ACCOUNT_ID: the Cloudflare account that runs Workers AI.
 * - CLOUDFLARE_AI_TOKEN (or CLOUDFLARE_API_TOKEN): an API token with the Workers AI permission only.
 * - AGENT_MODE_MODEL (optional): a Workers AI model id.
 *
 * With either of the first two missing, Agent mode stays on the test model
 * and changes nothing.
 */
export const DEFAULT_AGENT_MODE_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const TIMEOUT_MS = 20_000

type FetchLike = (input: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'json'>>

export function workersAiConfig(env: Record<string, string | undefined> = process.env) {
	const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim()
	const token = env.CLOUDFLARE_AI_TOKEN?.trim() || env.CLOUDFLARE_API_TOKEN?.trim()
	if (!accountId || !token || !/^[a-f0-9]{32}$/i.test(accountId)) return null
	const model = env.AGENT_MODE_MODEL?.trim() || DEFAULT_AGENT_MODE_MODEL
	if (!/^@cf\/[a-z0-9._/-]+$/i.test(model)) return null
	return { accountId, token, model }
}

export function createWorkersAiModel(
	env: Record<string, string | undefined> = process.env,
	fetchImpl: FetchLike = fetch,
): AgentModel | null {
	const config = workersAiConfig(env)
	if (!config) return null
	const url = `https://api.cloudflare.com/client/v4/accounts/${config.accountId}/ai/run/${config.model}`

	return async (prompt: string) => {
		const controller = new AbortController()
		const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
		try {
			const response = await fetchImpl(url, {
				method: 'POST',
				headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
				body: JSON.stringify({
					messages: [
						{
							role: 'system',
							content: 'You are Agent mode for NIL Roster. Respond with one valid JSON object only, matching the schema.',
						},
						{ role: 'user', content: prompt },
					],
					temperature: 0.2,
					max_tokens: 600,
					response_format: { type: 'json_schema', json_schema: AGENT_ACTION_JSON_SCHEMA },
				}),
				signal: controller.signal,
			})
			if (!response.ok) return null
			const payload = (await response.json().catch(() => null)) as
				| { success?: boolean; result?: { response?: unknown } }
				| null
			if (!payload || payload.success === false) return null
			return payload.result?.response ?? null
		} catch {
			return null
		} finally {
			clearTimeout(timer)
		}
	}
}
