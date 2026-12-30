import { AGENT_MODE_MAX_STEPS } from './config.js'
import { cleanSuggestions } from './guide.js'
import { vetAgentAction } from './policy.js'
import { buildAgentPrompt } from './prompt.js'
import { parseAgentAction, type AgentAction, type PlannedStep, type StepRequest } from './schema.js'

/**
 * Asks the model for one answer. Resolves to the model's JSON (already
 * parsed, or as text) or null when the model failed or is out of its daily
 * allowance. Never throws.
 */
export type AgentModel = (prompt: string) => Promise<unknown>

const TEST_MODEL_MESSAGE =
	"Agent mode is running on the test model, so it can't plan real steps yet. Nothing on the page was changed."

export function testModelAction(): AgentAction {
	return { kind: 'done', explanation: 'Test model: no real planning available.', message: TEST_MODEL_MESSAGE }
}

function noAnswerAction(): AgentAction {
	return {
		kind: 'ask_user',
		explanation: "Stopped: the AI didn't answer.",
		message: "The AI couldn't plan the next step just now, so I stopped. You can try again.",
	}
}

function toAction(raw: unknown): AgentAction | null {
	let value = raw
	if (typeof value === 'string') {
		const text = value.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
		const start = text.indexOf('{')
		const end = text.lastIndexOf('}')
		if (start < 0 || end <= start) return null
		try {
			value = JSON.parse(text.slice(start, end + 1))
		} catch {
			return null
		}
	}
	return parseAgentAction(value)
}

/**
 * Plans one step: asks the model for an action, then vets it against the page
 * it was planned for. The model never acts by itself; the browser carries the
 * step out only after this check, and checks it again before acting. With no
 * model set up, it answers with a harmless "test model" stop.
 */
export async function planAgentStep(request: StepRequest, model: AgentModel | null): Promise<PlannedStep> {
	if (request.stepIndex >= AGENT_MODE_MAX_STEPS) {
		return {
			action: {
				kind: 'done',
				explanation: 'Reached the step limit.',
				message: `I reached the ${AGENT_MODE_MAX_STEPS}-step limit and stopped. Check the steps list for what I did.`,
			},
			requiresApproval: false,
		}
	}
	if (!model) return { action: testModelAction(), requiresApproval: false }

	const prompt = buildAgentPrompt(request)
	let action: AgentAction | null = null
	for (let attempt = 0; attempt < 2 && !action; attempt += 1) {
		let raw: unknown = null
		try {
			raw = await model(prompt)
		} catch {
			raw = null
		}
		if (raw === null || raw === undefined) break
		action = toAction(raw)
	}
	if (!action) return { action: noAnswerAction(), requiresApproval: false }

	const step = vetAgentAction(action, request.snapshot)
	const suggestions =
		action.kind === 'done' || action.kind === 'ask_user' ? cleanSuggestions(action.suggestions) : []
	const { suggestions: _drop, ...cleanAction } = step.action
	const vetted: PlannedStep = { ...step, action: cleanAction }
	return suggestions.length ? { ...vetted, suggestions } : vetted
}
