import { switchIsOn } from './config'

/**
 * Whether to show the Agent mode button. The build switch
 * VITE_AGENT_MODE_ENABLED turns it on at build time. When that switch did not
 * reach the build, the button still shows if the server says Agent mode is on
 * (AGENT_MODE_ENABLED), so one server setting is enough to turn it on.
 */
export async function agentModeAvailable(
	env: Record<string, unknown> = import.meta.env,
	fetchImpl: typeof fetch = fetch
): Promise<boolean> {
	if (switchIsOn(env.VITE_AGENT_MODE_ENABLED)) return true
	try {
		const res = await fetchImpl('/api/agent-mode/step', { method: 'GET', headers: { Accept: 'application/json' } })
		if (!res.ok) return false
		const body = (await res.json()) as { enabled?: unknown }
		return body?.enabled === true
	} catch {
		return false
	}
}
