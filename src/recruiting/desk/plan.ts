/**
 * Data for the printable "Recruiting plan": one place that gathers the athlete's desk,
 * shortlist and offers so the print view stays a plain renderer.
 */

import type { RecruitingV2Contact } from '../v2/types'
import { RULES_CHECKED_ON } from '../rules/calendar'
import { contactLine, ruleSportLabel } from './contact'
import { formatIsoDate, type IsoDate } from './dates'
import { offerValue, type OfferValue } from './offers'
import type { DeskStore, Offer, Visit } from './types'
import { sortVisits } from './visits'

export const PLAN_SHORTLIST_LIMIT = 12

export type PlanShortlistRow = { name: string; place: string; status: string; notes: string }

export type RecruitingPlanData = {
	athleteName: string
	sportLabel: string
	gradYear: string
	contactText: string
	preparedOn: string
	rulesCheckedOn: string
	shortlist: PlanShortlistRow[]
	/** Starred programs left off to keep the plan to one or two pages. */
	shortlistMore: number
	visits: Visit[]
	offers: Array<{ offer: Offer; value: OfferValue }>
	checklist: Record<string, boolean>
	isMinorLikely: boolean
}

/** Offers for the plan: the ones picked for comparison, else all of them (max 4). */
export function planOffers(store: DeskStore): Offer[] {
	const picked = store.compareIds.map(id => store.offers.find(o => o.id === id)).filter((o): o is Offer => !!o)
	return (picked.length > 0 ? picked : store.offers).slice(0, 4)
}

export function buildRecruitingPlan(input: {
	store: DeskStore
	athleteName?: string | null
	profileSportName?: string | null
	shortlist: readonly RecruitingV2Contact[]
	today: IsoDate
}): RecruitingPlanData {
	const { store, today } = input
	const p = store.profile
	const sportLabel = p.sport ? ruleSportLabel(p.sport) : input.profileSportName?.trim() || 'Not set'
	const line = contactLine(p, today)
	const starred = input.shortlist
		.filter(c => c.starred)
		.map(c => ({ name: c.place.name, place: c.place.formattedAddress ?? '', status: c.status, notes: c.notes }))
	return {
		athleteName: input.athleteName?.trim() || 'Athlete',
		sportLabel,
		gradYear: p.gradYear ? String(p.gradYear) : 'Not set',
		contactText: line.text,
		preparedOn: formatIsoDate(today),
		rulesCheckedOn: formatIsoDate(RULES_CHECKED_ON),
		shortlist: starred.slice(0, PLAN_SHORTLIST_LIMIT),
		shortlistMore: Math.max(0, starred.length - PLAN_SHORTLIST_LIMIT),
		visits: sortVisits(store.visits),
		offers: planOffers(store).map(offer => ({ offer, value: offerValue(offer) })),
		checklist: store.checklist,
		isMinorLikely: p.stage !== 'college',
	}
}
