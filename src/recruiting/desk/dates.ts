/**
 * Small calendar-date helpers for the Recruiting Desk.
 * Dates are plain 'YYYY-MM-DD' strings (no time zone), so a rule date like June 15
 * means June 15 wherever the athlete lives.
 */

export type IsoDate = string

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export function isIsoDate(value: unknown): value is IsoDate {
	if (typeof value !== 'string') return false
	const m = ISO_RE.exec(value)
	if (!m) return false
	const y = Number(m[1])
	const mo = Number(m[2])
	const d = Number(m[3])
	if (mo < 1 || mo > 12 || d < 1) return false
	return d <= daysInMonth(y, mo)
}

export function daysInMonth(year: number, month1: number): number {
	return new Date(Date.UTC(year, month1, 0)).getUTCDate()
}

export function makeIsoDate(year: number, month1: number, day: number): IsoDate {
	return `${String(year).padStart(4, '0')}-${String(month1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Today's date on the device's own calendar. */
export function todayIso(now: Date = new Date()): IsoDate {
	return makeIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

function toUtcMs(date: IsoDate): number {
	const m = ISO_RE.exec(date)
	if (!m) return NaN
	return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
	return Math.round((toUtcMs(to) - toUtcMs(from)) / 86_400_000)
}

export function compareIso(a: IsoDate, b: IsoDate): number {
	return a < b ? -1 : a > b ? 1 : 0
}

const MONTHS = [
	'January', 'February', 'March', 'April', 'May', 'June',
	'July', 'August', 'September', 'October', 'November', 'December',
]

/** "June 15, 2026" with no locale or time-zone surprises. */
export function formatIsoDate(date: IsoDate): string {
	const m = ISO_RE.exec(date)
	if (!m) return date
	return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`
}

/** "Jan 4" style short form. */
export function formatIsoShort(date: IsoDate): string {
	const m = ISO_RE.exec(date)
	if (!m) return date
	return `${MONTHS[Number(m[2]) - 1].slice(0, 3)} ${Number(m[3])}`
}
