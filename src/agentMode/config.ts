/**
 * Agent mode limits and the server switch. Shared by the browser panel and the
 * /api/agent-mode/step function, so keep this file free of browser-only and
 * Vite-only code.
 *
 * Two switches, both off unless set to "true" (case, spaces and quotes ignored):
 * - VITE_AGENT_MODE_ENABLED (build time) shows the Agent mode button.
 * - AGENT_MODE_ENABLED (server) lets /api/agent-mode/step plan steps;
 *   otherwise it answers 404, whatever the button says.
 */
export const AGENT_MODE_MAX_STEPS = 25
export const AGENT_MODE_RATE_LIMIT_PER_MINUTE = 30
export const AGENT_MODE_GOAL_MAX_CHARS = 500

/** "true", "TRUE", " true " and "\"true\"" all count as on; anything else is off. */
export function switchIsOn(value: unknown): boolean {
	if (typeof value !== 'string') return false
	return value.trim().replace(/^["']|["']$/g, '').trim().toLowerCase() === 'true'
}

export function agentModeServerEnabled(env: Record<string, string | undefined> = process.env): boolean {
	return switchIsOn(env.AGENT_MODE_ENABLED)
}
