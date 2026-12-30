/**
 * Recruiting Desk data. Kept on this device (localStorage) for now, like recruiting v2.
 * Money figures are the athlete's own private notes; nothing here is sent anywhere.
 */

import type { Division, RuleSport } from '../rules/calendar'
import type { EnrollmentTerm } from '../rules/transfer'
import type { IsoDate } from './dates'

export type DeskStage = 'high_school' | 'college'

export type DeskProfile = {
	stage: DeskStage | null
	gradYear: number | null
	sport: RuleSport | null
	/** Division the athlete is mostly targeting, for the contact-date line. */
	targetDivision: Division
	/** Current college athletes only. */
	enrollStartYear: number | null
	enrollStartTerm: EnrollmentTerm
	seasonsUsed: number
}

export type OfferDivision = Division | 'JUCO' | 'Other'

export type YesNoUnknown = 'yes' | 'no' | 'unknown'

export type Offer = {
	id: string
	school: string
	division: OfferDivision
	sport: string
	/** Athletic aid as a percent of cost of attendance, 0-100. */
	scholarshipPercent: number
	/** The school's published yearly cost of attendance, in dollars. */
	costOfAttendance: number
	/** Revenue-share payment per year from the school, in dollars. */
	revenueSharePerYear: number
	revenueShareYears: number
	/** Third-party NIL estimate per year. Never guaranteed. */
	nilEstimatePerYear: number
	rosterSpotGuaranteed: YesNoUnknown
	/** Length of the aid or revenue-share agreement, in years. */
	contractYears: number
	buyoutTerms: string
	notes: string
	createdAt: string
	updatedAt: string
}

export type OfferInput = Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>

export type VisitKind = 'official' | 'unofficial'

export type Visit = {
	id: string
	school: string
	kind: VisitKind
	date: IsoDate | ''
	whoGoing: string
	questions: string
	learned: string
	createdAt: string
	updatedAt: string
}

export type VisitInput = Omit<Visit, 'id' | 'createdAt' | 'updatedAt'>

export type DeskStore = {
	version: 1
	profile: DeskProfile
	offers: Offer[]
	/** Offer ids picked for side-by-side comparison (2-4). */
	compareIds: string[]
	visits: Visit[]
	/** Commitment checklist: item id -> checked. */
	checklist: Record<string, boolean>
}
