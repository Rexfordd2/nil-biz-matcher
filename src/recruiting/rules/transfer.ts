/**
 * Transfer windows and the eligibility clock, for athletes already in college.
 *
 * EDIT HERE. Plain data, checked on RULES_CHECKED_ON from published summaries.
 * Confirm every window with your school's compliance office.
 */

import { compareIso, daysBetween, formatIsoDate, type IsoDate } from '../desk/dates'

export const TRANSFER_RULES_CHECKED_ON = '2026-12-30'

export type TransferWindow = {
	id: string
	label: string
	/** Who the window applies to, in plain words. */
	appliesTo: string
	start: IsoDate
	end: IsoDate
	note: string
}

export const TRANSFER_WINDOWS: readonly TransferWindow[] = [
	{
		id: 'football-fbs-fcs-2027',
		label: 'Football transfer window (FBS and FCS)',
		appliesTo: 'Division I football players (FBS and FCS)',
		start: '2027-01-04',
		end: '2027-02-08',
		note: 'One window for the 2026-27 year. Your name goes in the transfer portal through your school\u2019s compliance office.',
	},
]

export const OTHER_SPORTS_WINDOW_NOTE =
	'Other sports have their own windows, usually set around the end of each season. Check your sport\u2019s window with your compliance office before you enter the portal.'

export const ALERT_LEAD_DAYS = 30

export type WindowStatus =
	| { state: 'open'; daysLeft: number }
	| { state: 'soon'; daysUntil: number }
	| { state: 'later'; daysUntil: number }
	| { state: 'closed' }

/** Where today falls against a window. 'soon' means it opens within ALERT_LEAD_DAYS. */
export function transferWindowStatus(window: Pick<TransferWindow, 'start' | 'end'>, today: IsoDate): WindowStatus {
	if (compareIso(today, window.end) > 0) return { state: 'closed' }
	if (compareIso(today, window.start) >= 0) return { state: 'open', daysLeft: daysBetween(today, window.end) }
	const daysUntil = daysBetween(today, window.start)
	return daysUntil <= ALERT_LEAD_DAYS ? { state: 'soon', daysUntil } : { state: 'later', daysUntil }
}

export type TransferAlert = { window: TransferWindow; status: WindowStatus; message: string }

/** Windows that are open now or open within 30 days, with a plain message. */
export function activeTransferAlerts(today: IsoDate, windows: readonly TransferWindow[] = TRANSFER_WINDOWS): TransferAlert[] {
	const out: TransferAlert[] = []
	for (const w of windows) {
		const status = transferWindowStatus(w, today)
		if (status.state === 'open') {
			out.push({
				window: w,
				status,
				message: `${w.label} is open until ${formatIsoDate(w.end)} (${status.daysLeft} day${status.daysLeft === 1 ? '' : 's'} left).`,
			})
		} else if (status.state === 'soon') {
			out.push({
				window: w,
				status,
				message: `${w.label} opens ${formatIsoDate(w.start)} (in ${status.daysUntil} day${status.daysUntil === 1 ? '' : 's'}) and closes ${formatIsoDate(w.end)}.`,
			})
		}
	}
	return out
}

/** A federal bill reported on 2026-12-23. Kept as "pending" until confirmed signed. */
export const FEDERAL_TRANSFER_BILL = {
	status: 'pending' as const,
	checkedOn: '2026-12-23',
	text:
		'A federal bill that passed Congress on December 20, 2026 would allow one transfer without penalty. ' +
		'As of December 23, 2026 it was not confirmed as signed into law, so treat it as pending and ask your compliance office.',
}

export const ELIGIBILITY_CLOCK_NOTE =
	'Under current NCAA Division I rules, athletes generally have five calendar years to play four seasons. ' +
	'The clock starts when you first enroll full time at any college, and it keeps running if you redshirt, sit out or transfer. ' +
	'Waivers and proposed rule changes exist, so confirm your own clock with your compliance office.'

export type EnrollmentTerm = 'fall' | 'spring'

export type EligibilityClock = {
	/** Last academic year inside the five-year window, e.g. "2028-29". */
	lastAcademicYear: string
	/** Approximate end of the window (end of the spring term of that year). */
	endsAround: string
	seasonsRemaining: number
	yearsRemaining: number
}

/**
 * Five-year clock from the first full-time term. Fall 2024 start: window runs through
 * the 2028-29 academic year. A spring start counts from the academic year it falls in.
 */
export function eligibilityClock(
	startYear: number,
	term: EnrollmentTerm,
	seasonsUsed: number,
	today: IsoDate
): EligibilityClock | null {
	if (!Number.isInteger(startYear) || startYear < 1990 || startYear > 2100) return null
	const firstAcademicYearStart = term === 'fall' ? startYear : startYear - 1
	const lastStart = firstAcademicYearStart + 4
	const lastAcademicYear = `${lastStart}-${String((lastStart + 1) % 100).padStart(2, '0')}`
	const used = Math.max(0, Math.min(4, Math.floor(Number.isFinite(seasonsUsed) ? seasonsUsed : 0)))
	const todayYear = Number(today.slice(0, 4))
	const todayMonth = Number(today.slice(5, 7))
	const currentAcademicStart = todayMonth >= 7 ? todayYear : todayYear - 1
	const yearsRemaining = Math.max(0, lastStart - currentAcademicStart + 1)
	return {
		lastAcademicYear,
		endsAround: `the end of spring ${lastStart + 1}`,
		seasonsRemaining: Math.min(4 - used, yearsRemaining),
		yearsRemaining,
	}
}
