/**
 * NIL reporting and tax constants used by the Deals compliance kit.
 *
 * Source (disclosure rules): the College Sports Commission's NIL Go page, as of Dec 2026:
 * Division I college athletes report third-party NIL deals and payments once the total
 * from one payer reaches $600 or more, within 5 business days of entering the deal or
 * receiving the payment. We read the $600 line as an aggregate over a rolling 12 months
 * (the safe reading). No holiday calendar is applied: only Saturdays and Sundays are skipped.
 *
 * Source (tax dates and 1099 line): IRS, https://www.irs.gov/ (estimated taxes, Form 1099-NEC
 * and 1099-MISC). These are general dates; when one falls on a weekend or holiday the IRS
 * moves it to the next business day.
 *
 * Educational only. Not legal or tax advice. Rules change: re-check before relying on them.
 */

export const RULES_CHECKED_ON = '2026-12-30'

export const RULES_CHECKED_LABEL = 'Rules checked Dec 30, 2026. Confirm with your compliance office.'

/** Total from one payer at or above which NIL Go reporting is required. */
export const NIL_GO_REPORTING_THRESHOLD_USD = 600

/** Window used to add up a payer's total (rolling, safe reading). */
export const NIL_GO_AGGREGATION_WINDOW_DAYS = 365

/** Business days allowed to report after entering a deal or receiving a payment. */
export const NIL_GO_REPORTING_BUSINESS_DAYS = 5

/**
 * A US payer paying at least this much in a calendar year usually sends a Form 1099-NEC or 1099-MISC.
 * The 2025 federal tax law raised the line from $600 to $2,000 for payments made after Dec 31, 2025
 * (IRS 2026 instructions for Forms 1099-MISC and 1099-NEC); it is indexed for inflation after 2026.
 */
export const FORM_1099_THRESHOLD_USD = 2000
export const FORM_1099_THRESHOLD_BEFORE_2026_USD = 600

/** The 1099-NEC / 1099-MISC line for payments made in a given calendar year. */
export function form1099ThresholdFor(year: number): number {
	return year <= 2025 ? FORM_1099_THRESHOLD_BEFORE_2026_USD : FORM_1099_THRESHOLD_USD
}

/** Suggested share of NIL income to set aside for taxes (an estimate, not advice). */
export const DEFAULT_TAX_SET_ASIDE_PERCENT = 25

export const IRS_URL = 'https://www.irs.gov/'

/** Federal quarterly estimated-tax due dates as month/day; the fourth is in the next year. */
export const QUARTERLY_ESTIMATE_DATES: ReadonlyArray<{ label: string; month: number; day: number; nextYear: boolean }> = [
	{ label: 'Q1 (Jan to Mar income)', month: 4, day: 15, nextYear: false },
	{ label: 'Q2 (Apr to May income)', month: 6, day: 15, nextYear: false },
	{ label: 'Q3 (Jun to Aug income)', month: 9, day: 15, nextYear: false },
	{ label: 'Q4 (Sep to Dec income)', month: 1, day: 15, nextYear: true },
]
