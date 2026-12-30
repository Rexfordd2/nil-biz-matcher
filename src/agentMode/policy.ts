import type { AgentAction, PageSnapshot, PlannedStep, SnapshotElement } from './schema.js'

/**
 * Agent mode safety rules. Pure functions, shared by the step function and the
 * browser, so a step the server allowed is checked again right before the
 * browser acts on it.
 *
 * Many NIL Roster athletes are minors. So, for every athlete, the agent never
 * sends, submits, signs, accepts, pays, shares, connects or deletes for them:
 * it points at the button and stops, and the athlete presses it themselves.
 * Smaller changes, like saving a draft or adding a row, wait for Allow.
 */

/** Agent mode only works inside the signed-in app. */
export const AGENT_ALLOWED_PATH_PREFIX = '/app'

/** Pages the agent never opens, even inside the app. */
const BLOCKED_PATH_PATTERN =
	/(^|\/)(settings|auth|login|logout|sign-in|sign-up|signup|account|billing|payment|checkout|security|delete|debug|api)(\/|$)/i

/** Fields the agent never reads or types into. */
const SENSITIVE_FIELD_PATTERN =
	/password|passcode|card|cvc|cvv|ccv|expir|iban|routing|account.?number|ssn|social.?security|tax.?id|\btin\b|one.?time|otp|verification.?code|token|secret|api.?key|pairing.?code|connect.?code/i
const SENSITIVE_INPUT_TYPES: ReadonlySet<string> = new Set(['password', 'hidden', 'file'])

/** Labels the agent must not press at all, not even to point at. */
const FORBIDDEN_LABEL_PATTERN =
	/delete (my )?account|close (my )?account|sign out|log out|logout|billing|payment method|change password|reset password|two.?factor|2fa|security key/i

/**
 * Steps that speak, commit or spend for the athlete. The agent never presses
 * these; the athlete does. Checked before the Allow list.
 */
const HAND_OFF_LABEL_PATTERN =
	/\b(send|submit|sign|e-?sign|accept|agree|consent|i confirm|confirm|pay|buy|purchase|checkout|donate|apply|share|publish|post|invite|connect|pair|disconnect|unlink|delete|remove|blast|email|request|book|join|subscribe|register|enroll|enrol|verify|certify|attest|approve|grant|revoke|upload)\b/i

/** Form buttons that only look things up, so the agent may press them. */
const SAFE_SUBMIT_LABEL_PATTERN = /^(search|find|filter|show results|look up|lookup|go)\b/i

/** Changes that stay inside the athlete's own workspace: Allow first. */
const ALLOW_LABEL_PATTERN =
	/\b(save|add|create|new|update|edit|mark|archive|restore|move|set|turn on|turn off|enable|disable|import|export|download|print|copy|clear|reset|undo|complete|finish|start|track|shortlist|star|favorite|favourite|pin)\b/i

export function normalizeAgentPath(path: string): string | null {
	const trimmed = path.trim()
	if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null
	if (/[\s\\]/.test(trimmed) || /^\/[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null
	return trimmed
}

export function agentPathAllowed(path: string): boolean {
	const normalized = normalizeAgentPath(path)
	if (!normalized) return false
	const pathname = normalized.split(/[?#]/)[0] ?? ''
	const inside = pathname === AGENT_ALLOWED_PATH_PREFIX || pathname.startsWith(`${AGENT_ALLOWED_PATH_PREFIX}/`)
	if (!inside) return false
	return !BLOCKED_PATH_PATTERN.test(pathname.slice(AGENT_ALLOWED_PATH_PREFIX.length))
}

export function fieldLooksSensitive(field: {
	inputType?: string | null
	name?: string | null
	id?: string | null
	label?: string | null
	autocomplete?: string | null
}): boolean {
	const type = field.inputType?.toLowerCase() ?? ''
	if (SENSITIVE_INPUT_TYPES.has(type)) return true
	const autocomplete = field.autocomplete?.toLowerCase() ?? ''
	if (/cc-|one-time-code|current-password|new-password/.test(autocomplete)) return true
	const text = [field.name, field.id, field.label].filter(Boolean).join(' ')
	return SENSITIVE_FIELD_PATTERN.test(text)
}

export function labelIsForbidden(label: string): boolean {
	return FORBIDDEN_LABEL_PATTERN.test(label)
}

const PRESSABLE: ReadonlySet<SnapshotElement['role']> = new Set(['button', 'menuitem', 'checkbox', 'radio', 'tab'])

/** Whether pressing this is the athlete's own step. Returns the reason, or null. */
export function elementIsHandOff(element: Pick<SnapshotElement, 'role' | 'label' | 'submits' | 'path'>): string | null {
	const label = element.label.slice(0, 60)
	if (element.role === 'link' && element.path?.startsWith('external:')) {
		return `"${label}" opens another site, so that one is yours to open.`
	}
	if (element.role === 'link' && /^(mailto|tel|sms):/i.test(element.path ?? '')) {
		return `"${label}" starts a message, so that one is yours to press.`
	}
	// A link to another NIL Roster page only opens that page.
	if (element.role === 'link' && element.path?.startsWith('/')) return null
	if (element.role !== 'tab' && (PRESSABLE.has(element.role) || element.role === 'link') && HAND_OFF_LABEL_PATTERN.test(element.label)) {
		return `"${label}" sends, signs, shares or commits something, so that one is yours to press.`
	}
	if (element.submits && !SAFE_SUBMIT_LABEL_PATTERN.test(element.label.trim())) {
		return `"${label}" submits a form, so that one is yours to press.`
	}
	return null
}

export function elementNeedsApproval(element: Pick<SnapshotElement, 'role' | 'label' | 'path'>): string | null {
	if (element.role === 'tab') return null
	if ((PRESSABLE.has(element.role) || (element.role === 'link' && !element.path)) && ALLOW_LABEL_PATTERN.test(element.label)) {
		return `"${element.label.slice(0, 60)}" may save or change something.`
	}
	return null
}

function stop(explanation: string, message: string): PlannedStep {
	return { action: { kind: 'ask_user', explanation, message }, requiresApproval: false }
}

/**
 * Checks a planned action against the page it was planned for. Anything that
 * fails turns into a stop that tells the athlete, never a silent retry.
 */
export function vetAgentAction(action: AgentAction, snapshot: PageSnapshot): PlannedStep {
	if (action.kind === 'done' || action.kind === 'ask_user') {
		return { action, requiresApproval: false }
	}

	if (action.kind === 'scroll') {
		return { action: { ...action, direction: action.direction ?? 'down' }, requiresApproval: false }
	}

	if (action.kind === 'navigate') {
		const path = action.path ? normalizeAgentPath(action.path) : null
		if (!path || !agentPathAllowed(path)) {
			return stop(
				'Stopped before leaving NIL Roster.',
				'I can only work inside your NIL Roster screens, and not in Settings, so I stopped there.',
			)
		}
		return { action: { ...action, path }, requiresApproval: false }
	}

	const element = snapshot.elements.find(candidate => candidate.ref === action.ref)
	if (!element) {
		return stop("Stopped: that item isn't on the page.", "I couldn't find that item on this page, so I stopped.")
	}
	if (element.disabled) {
		return stop('Stopped: that item is turned off.', 'That item is turned off right now, so I stopped.')
	}
	if (labelIsForbidden(element.label)) {
		return stop(
			'Stopped before an account or security setting.',
			`"${element.label.slice(0, 60)}" is yours to do yourself, so I stopped there.`,
		)
	}

	if (action.kind === 'type') {
		if (element.role !== 'textbox' || fieldLooksSensitive({ inputType: element.inputType, label: element.label })) {
			return stop('Stopped before a protected field.', "I don't type into that kind of field, so I stopped.")
		}
		if (typeof action.text !== 'string') {
			return stop('Stopped: nothing to type.', "I wasn't sure what to type, so I stopped.")
		}
		return { action, requiresApproval: false }
	}

	if (action.kind === 'select') {
		if (element.role !== 'select' || typeof action.text !== 'string') {
			return stop("Stopped: that isn't a list to pick from.", "I couldn't pick from that, so I stopped.")
		}
		return { action, requiresApproval: false }
	}

	// click
	const handOff = elementIsHandOff(element)
	if (handOff) {
		return { action, requiresApproval: false, handOff: true, handOffReason: handOff }
	}
	if (element.role === 'link' && element.path && !agentPathAllowed(element.path)) {
		return stop('Stopped before leaving NIL Roster.', 'That link goes outside your NIL Roster screens, so I stopped there.')
	}
	const reason = elementNeedsApproval(element)
	return reason ? { action, requiresApproval: true, approvalReason: reason } : { action, requiresApproval: false }
}
