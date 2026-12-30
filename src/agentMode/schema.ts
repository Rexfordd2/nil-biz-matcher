import { AGENT_MODE_GOAL_MAX_CHARS, AGENT_MODE_MAX_STEPS } from './config.js'

/**
 * Shapes Agent mode passes between the browser, the step function and the
 * model, with hand-written checks (the app has no schema library, and adding
 * one would be a new dependency).
 */

export const ELEMENT_ROLES = ['button', 'link', 'textbox', 'checkbox', 'radio', 'select', 'tab', 'menuitem'] as const
export type ElementRole = (typeof ELEMENT_ROLES)[number]

export type SnapshotElement = {
	ref: string
	role: ElementRole
	label: string
	inputType?: string
	/** Only for lists, so the model can see what is picked. Typed text is never sent. */
	value?: string
	checked?: boolean
	disabled?: boolean
	/** Same-origin path for links, or "external:host". Never a full URL. */
	path?: string
	submits?: boolean
	options?: string[]
}

export type PageSnapshot = {
	path: string
	title: string
	headings: string[]
	elements: SnapshotElement[]
}

export const ACTION_KINDS = ['click', 'type', 'select', 'navigate', 'scroll', 'done', 'ask_user'] as const
export type ActionKind = (typeof ACTION_KINDS)[number]

export type AgentAction = {
	kind: ActionKind
	ref?: string
	text?: string
	path?: string
	direction?: 'up' | 'down'
	explanation: string
	message?: string
	suggestions?: string[]
}

export type HistoryEntry = { explanation: string; outcome: string }

export type StepRequest = {
	goal: string
	snapshot: PageSnapshot
	history: HistoryEntry[]
	stepIndex: number
}

export type PlannedStep = {
	action: AgentAction
	/** The athlete presses Allow before the browser acts. */
	requiresApproval: boolean
	approvalReason?: string
	/**
	 * The step is the athlete's own to take (send, submit, sign, accept, pay,
	 * share, connect, delete). The browser highlights it and stops without
	 * pressing it, whatever the athlete answers.
	 */
	handOff?: boolean
	handOffReason?: string
	/** Next goals the athlete can tap, already cleaned. */
	suggestions?: string[]
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value)

function str(value: unknown, max: number): string | undefined {
	if (typeof value !== 'string') return undefined
	return value.length > max ? undefined : value
}

function optStr(source: Record<string, unknown>, key: string, max: number): string | undefined | null {
	if (!(key in source) || source[key] === undefined || source[key] === null) return undefined
	const value = str(source[key], max)
	return value === undefined ? null : value
}

function parseElement(raw: unknown): SnapshotElement | null {
	if (!isObject(raw)) return null
	const ref = str(raw.ref, 10)
	if (!ref || !/^e\d{1,4}$/.test(ref)) return null
	if (!ELEMENT_ROLES.includes(raw.role as ElementRole)) return null
	const label = str(raw.label, 160)
	if (label === undefined) return null
	const element: SnapshotElement = { ref, role: raw.role as ElementRole, label }
	const inputType = optStr(raw, 'inputType', 30)
	const value = optStr(raw, 'value', 200)
	const path = optStr(raw, 'path', 300)
	if (inputType === null || value === null || path === null) return null
	if (inputType) element.inputType = inputType
	if (value) element.value = value
	if (path) element.path = path
	if (typeof raw.checked === 'boolean') element.checked = raw.checked
	if (typeof raw.disabled === 'boolean') element.disabled = raw.disabled
	if (typeof raw.submits === 'boolean') element.submits = raw.submits
	if (raw.options !== undefined) {
		if (!Array.isArray(raw.options) || raw.options.length > 30) return null
		const options = raw.options.map(o => str(o, 80))
		if (options.some(o => o === undefined)) return null
		element.options = options as string[]
	}
	return element
}

export function parseSnapshot(raw: unknown): PageSnapshot | null {
	if (!isObject(raw)) return null
	const path = str(raw.path, 300)
	const title = str(raw.title, 200)
	if (path === undefined || title === undefined) return null
	if (!Array.isArray(raw.headings) || raw.headings.length > 25) return null
	const headings = raw.headings.map(h => str(h, 160))
	if (headings.some(h => h === undefined)) return null
	if (!Array.isArray(raw.elements) || raw.elements.length > 150) return null
	const elements = raw.elements.map(parseElement)
	if (elements.some(e => e === null)) return null
	return { path, title, headings: headings as string[], elements: elements as SnapshotElement[] }
}

export function parseStepRequest(raw: unknown): StepRequest | null {
	if (!isObject(raw)) return null
	const goal = typeof raw.goal === 'string' ? raw.goal.trim() : ''
	if (!goal || goal.length > AGENT_MODE_GOAL_MAX_CHARS) return null
	const snapshot = parseSnapshot(raw.snapshot)
	if (!snapshot) return null
	if (!Array.isArray(raw.history) || raw.history.length > AGENT_MODE_MAX_STEPS) return null
	const history: HistoryEntry[] = []
	for (const entry of raw.history) {
		if (!isObject(entry)) return null
		const explanation = str(entry.explanation, 240)
		const outcome = str(entry.outcome, 240)
		if (explanation === undefined || outcome === undefined) return null
		history.push({ explanation, outcome })
	}
	const stepIndex = raw.stepIndex
	if (typeof stepIndex !== 'number' || !Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex > AGENT_MODE_MAX_STEPS) {
		return null
	}
	return { goal, snapshot, history, stepIndex }
}

/** Checks what the model answered. Anything malformed is rejected, not repaired. */
export function parseAgentAction(raw: unknown): AgentAction | null {
	if (!isObject(raw)) return null
	if (!ACTION_KINDS.includes(raw.kind as ActionKind)) return null
	const explanation = str(raw.explanation, 240)
	if (!explanation || !explanation.trim()) return null
	const action: AgentAction = { kind: raw.kind as ActionKind, explanation: explanation.trim() }
	const ref = optStr(raw, 'ref', 10)
	const text = optStr(raw, 'text', 500)
	const path = optStr(raw, 'path', 300)
	const message = optStr(raw, 'message', 500)
	if (ref === null || text === null || path === null || message === null) return null
	if (ref) action.ref = ref
	if (text !== undefined) action.text = text
	if (path) action.path = path
	if (message) action.message = message
	if (raw.direction === 'up' || raw.direction === 'down') action.direction = raw.direction
	if (Array.isArray(raw.suggestions)) {
		action.suggestions = raw.suggestions.filter((s): s is string => typeof s === 'string').slice(0, 5)
	}
	return action
}

/** JSON schema for the model's answer, for Workers AI JSON mode. */
export const AGENT_ACTION_JSON_SCHEMA = {
	type: 'object',
	properties: {
		kind: { type: 'string', enum: [...ACTION_KINDS] },
		ref: { type: 'string' },
		text: { type: 'string' },
		path: { type: 'string' },
		direction: { type: 'string', enum: ['up', 'down'] },
		explanation: { type: 'string' },
		message: { type: 'string' },
		suggestions: { type: 'array', items: { type: 'string' } },
	},
	required: ['kind', 'explanation'],
} as const
