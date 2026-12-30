import { load, save } from './storage'
import {
	AGENT_CHECK_ITEMS,
	type AgentAnswer,
	type AgentCheckItem,
} from '../data/agentCheck'

/** Stores yes/no/unsure answers only. No names, fees or contract text. */
export const AGENT_CHECK_KEY = 'learn.agentCheck'

export type AgentCheckAnswers = Record<string, AgentAnswer>

export type AgentCheckLevel = 'clear' | 'caution' | 'stop'

export type AgentCheckResult = {
	items: AgentCheckItem[]
	answered: number
	flags: AgentCheckItem[]
	unsure: AgentCheckItem[]
	level: AgentCheckLevel
	/** Questions to ask before signing: flagged and unsure first, then the rest */
	questionsToAsk: string[]
}

export function itemsForMode(minorsMode: boolean): AgentCheckItem[] {
	return AGENT_CHECK_ITEMS.filter((i) => minorsMode || !i.minorsOnly)
}

export function normalizeAgentAnswers(raw: unknown): AgentCheckAnswers {
	const out: AgentCheckAnswers = {}
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
	const known = new Set(AGENT_CHECK_ITEMS.map((i) => i.id))
	for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
		if (known.has(k) && (v === 'yes' || v === 'no' || v === 'unsure')) out[k] = v
	}
	return out
}

export function loadAgentAnswers(): AgentCheckAnswers {
	return normalizeAgentAnswers(load<unknown>(AGENT_CHECK_KEY, {}))
}

export function saveAgentAnswers(answers: AgentCheckAnswers): void {
	save(AGENT_CHECK_KEY, normalizeAgentAnswers(answers))
}

export function isFlagged(item: AgentCheckItem, answer: AgentAnswer | undefined): boolean {
	return answer === item.flagWhen
}

export function scoreAgentCheck(answers: AgentCheckAnswers, minorsMode: boolean): AgentCheckResult {
	const items = itemsForMode(minorsMode)
	const flags = items.filter((i) => isFlagged(i, answers[i.id]))
	const unsure = items.filter((i) => answers[i.id] === 'unsure')
	const answered = items.filter((i) => answers[i.id] !== undefined).length

	let level: AgentCheckLevel = 'clear'
	const guardianMissing = minorsMode && flags.some((f) => f.id === 'guardian_signs')
	if (flags.length >= 3 || guardianMissing) level = 'stop'
	else if (flags.length > 0 || unsure.length > 0) level = 'caution'

	const priority = [...flags, ...unsure]
	const rest = items.filter((i) => !priority.includes(i))
	const questionsToAsk = [...priority, ...rest].map((i) => i.ask)

	return { items, answered, flags, unsure, level, questionsToAsk }
}

export function levelLabel(level: AgentCheckLevel): string {
	switch (level) {
		case 'stop':
			return 'Stop and get help before signing'
		case 'caution':
			return 'Get answers in writing before signing'
		default:
			return 'No red flags in your answers so far'
	}
}
