/** Date helpers that work on plain YYYY-MM-DD strings in UTC, so time zones never shift a day. */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function isIsoDate(value: unknown): value is string {
	if (typeof value !== 'string') return false
	const m = ISO_DATE.exec(value)
	if (!m) return false
	const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
	return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3])
}

function toUtc(iso: string): Date {
	const m = ISO_DATE.exec(iso)
	if (!m) throw new Error(`Invalid date: ${iso}`)
	return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
}

function fromUtc(d: Date): string {
	return d.toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
	const d = toUtc(iso)
	d.setUTCDate(d.getUTCDate() + days)
	return fromUtc(d)
}

export function isWeekend(iso: string): boolean {
	const day = toUtc(iso).getUTCDay()
	return day === 0 || day === 6
}

/**
 * The date `count` business days after `iso`. The start day itself is not counted,
 * Saturdays and Sundays are skipped, and no holidays are applied.
 */
export function addBusinessDays(iso: string, count: number): string {
	let current = iso
	let left = count
	while (left > 0) {
		current = addDays(current, 1)
		if (!isWeekend(current)) left -= 1
	}
	return current
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
	return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000)
}

/** Today's date in the user's own time zone as YYYY-MM-DD. */
export function localToday(now: Date = new Date()): string {
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Dec 30, 2026" from "2026-12-30"; empty string for anything else. */
export function formatDate(iso: string | undefined): string {
	if (!iso || !isIsoDate(iso)) return ''
	const [y, m, d] = iso.split('-').map(Number)
	return `${MONTHS[m - 1]} ${d}, ${y}`
}

export function yearOf(iso: string | undefined): number | undefined {
	if (!iso || !isIsoDate(iso)) return undefined
	return Number(iso.slice(0, 4))
}
