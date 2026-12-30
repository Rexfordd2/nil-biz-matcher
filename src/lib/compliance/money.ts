/** Amounts are treated as US dollars. Non-finite or negative numbers count as 0. */
export function safeAmount(value: unknown): number {
	return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

export function roundCents(value: number): number {
	return Math.round(value * 100) / 100
}

export function formatUsd(value: number): string {
	const rounded = roundCents(value)
	return `$${rounded.toLocaleString('en-US', { minimumFractionDigits: rounded % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`
}
