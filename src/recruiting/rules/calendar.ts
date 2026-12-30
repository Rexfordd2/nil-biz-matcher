/**
 * When college coaches may first contact a recruit, by division and sport.
 *
 * EDIT HERE. This is plain data so it can be corrected without touching any logic.
 * Every entry comes from widely published summaries of NCAA and NAIA rules, not from
 * the rulebooks themselves, so every entry is marked "verify". Rules change most years.
 *
 * Grad year math: for the high school class of G, sophomore year ends in the spring of
 * G-2 and junior year starts in the fall of G-2 (class of 2028: June 15, 2026 and
 * Sept 1, 2026).
 */

import { makeIsoDate, type IsoDate } from '../desk/dates'

export const RULES_CHECKED_ON = '2026-12-30'

export const RULES_SOURCE_NOTE =
	'Built from widely published summaries of NCAA Division I, II and III and NAIA recruiting rules. ' +
	'These are not the official rulebooks. Verify on the NCAA site or with your coach before you rely on a date.'

export type Division = 'D1' | 'D2' | 'D3' | 'NAIA'

export const DIVISIONS: ReadonlyArray<{ id: Division; label: string }> = [
	{ id: 'D1', label: 'NCAA Division I' },
	{ id: 'D2', label: 'NCAA Division II' },
	{ id: 'D3', label: 'NCAA Division III' },
	{ id: 'NAIA', label: 'NAIA' },
]

/** Sport keys used by the rules table. 'other' covers every sport without its own row. */
export type RuleSport =
	| 'football'
	| 'mens_basketball'
	| 'womens_basketball'
	| 'baseball'
	| 'softball'
	| 'mens_lacrosse'
	| 'womens_lacrosse'
	| 'mens_ice_hockey'
	| 'volleyball'
	| 'soccer'
	| 'track_cross_country'
	| 'swimming_diving'
	| 'other'

export const RULE_SPORTS: ReadonlyArray<{ id: RuleSport; label: string }> = [
	{ id: 'football', label: 'Football' },
	{ id: 'mens_basketball', label: "Basketball (men's)" },
	{ id: 'womens_basketball', label: "Basketball (women's)" },
	{ id: 'baseball', label: 'Baseball' },
	{ id: 'softball', label: 'Softball' },
	{ id: 'mens_lacrosse', label: "Lacrosse (men's)" },
	{ id: 'womens_lacrosse', label: "Lacrosse (women's)" },
	{ id: 'mens_ice_hockey', label: "Ice hockey (men's)" },
	{ id: 'volleyball', label: 'Volleyball' },
	{ id: 'soccer', label: 'Soccer' },
	{ id: 'track_cross_country', label: 'Track & field / cross country' },
	{ id: 'swimming_diving', label: 'Swimming & diving' },
	{ id: 'other', label: 'Another sport' },
]

/**
 * How the first-contact date is worked out.
 * - june15AfterSophomore: June 15 after sophomore year (G-2)
 * - sept1Junior: September 1 of junior year (G-2)
 * - jan1Sophomore: January 1 of sophomore year (G-2)
 * - fewLimits: no fixed first-contact date for this level
 */
export type FirstContactKind = 'june15AfterSophomore' | 'sept1Junior' | 'jan1Sophomore' | 'fewLimits'

export type ContactRule = {
	division: Division
	/** A specific sport, or 'other' for the division's default row. */
	sport: RuleSport
	kind: FirstContactKind
	/** Plain-language summary shown to athletes and parents. */
	summary: string
	/** Where the summary came from and anything uncertain about it. */
	sourceNote: string
	/** Always true for now: these come from summaries, not the rulebook. */
	verify: true
}

const SUMMARY_SOURCE = 'Widely published summary of NCAA rules (checked 2026-12-30).'

export const CONTACT_RULES: readonly ContactRule[] = [
	// ---- NCAA Division I ----
	{
		division: 'D1',
		sport: 'other',
		kind: 'june15AfterSophomore',
		summary:
			'Most Division I sports: coaches may call, text, message and send recruiting material from June 15 after sophomore year.',
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'football',
		kind: 'sept1Junior',
		summary:
			'Division I football: recruiting material and private messages from September 1 of junior year. Phone-call and in-person dates have their own windows.',
		sourceNote: `${SUMMARY_SOURCE} Football phone-call windows have changed often; confirm the current ones.`,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'mens_basketball',
		kind: 'june15AfterSophomore',
		summary: "Division I men's basketball: calls, texts and recruiting material from June 15 after sophomore year.",
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'womens_basketball',
		kind: 'sept1Junior',
		summary: "Division I women's basketball: calls, texts and recruiting material from September 1 of junior year.",
		sourceNote: `${SUMMARY_SOURCE} Some summaries differ for women's basketball; confirm.`,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'baseball',
		kind: 'sept1Junior',
		summary: 'Division I baseball: recruiting conversations and contact from September 1 of junior year.',
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'softball',
		kind: 'sept1Junior',
		summary: 'Division I softball: recruiting conversations and contact from September 1 of junior year.',
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'mens_lacrosse',
		kind: 'sept1Junior',
		summary: "Division I men's lacrosse: recruiting conversations and contact from September 1 of junior year.",
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'womens_lacrosse',
		kind: 'sept1Junior',
		summary: "Division I women's lacrosse: recruiting conversations and contact from September 1 of junior year.",
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	{
		division: 'D1',
		sport: 'mens_ice_hockey',
		kind: 'jan1Sophomore',
		summary: "Division I men's ice hockey: calls and recruiting material from January 1 of sophomore year.",
		sourceNote: `${SUMMARY_SOURCE} Summaries differ for men's ice hockey; confirm.`,
		verify: true,
	},
	// ---- NCAA Division II ----
	{
		division: 'D2',
		sport: 'other',
		kind: 'june15AfterSophomore',
		summary: 'Division II, all sports: calls, texts, messages and recruiting material from June 15 after sophomore year.',
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	// ---- NCAA Division III ----
	{
		division: 'D3',
		sport: 'other',
		kind: 'fewLimits',
		summary:
			'Division III: few contact limits. Coaches may send material and reply at any time; in-person contact off campus generally waits until after sophomore year.',
		sourceNote: SUMMARY_SOURCE,
		verify: true,
	},
	// ---- NAIA ----
	{
		division: 'NAIA',
		sport: 'other',
		kind: 'fewLimits',
		summary: 'NAIA: few contact limits. Coaches may contact athletes at any time.',
		sourceNote: 'Widely published summary of NAIA rules (checked 2026-12-30).',
		verify: true,
	},
]

/** General guidance on recruiting periods. Deliberately no dates: they change each year by sport. */
export const PERIOD_GUIDANCE: ReadonlyArray<{ name: string; text: string }> = [
	{
		name: 'Contact period',
		text: 'Coaches may meet you and your family in person, on or off campus, and keep calling and messaging.',
	},
	{
		name: 'Evaluation period',
		text: 'Coaches may watch you play or practice off campus but may not talk with you in person there.',
	},
	{
		name: 'Quiet period',
		text: 'In-person contact only on the college campus. Calls and messages are usually still allowed.',
	},
	{
		name: 'Dead period',
		text: 'No in-person recruiting contact anywhere. Calls, texts and email are usually still allowed.',
	},
]

/** Find the best rule: the sport's own row, else the division's default row. */
export function findContactRule(division: Division, sport: RuleSport): ContactRule | null {
	return (
		CONTACT_RULES.find(r => r.division === division && r.sport === sport) ??
		CONTACT_RULES.find(r => r.division === division && r.sport === 'other') ??
		null
	)
}

/** The first date coaches may reach out, or null when the level has few limits. */
export function firstContactDate(kind: FirstContactKind, gradYear: number): IsoDate | null {
	if (!Number.isInteger(gradYear)) return null
	const springOfSophomore = gradYear - 2
	switch (kind) {
		case 'june15AfterSophomore':
			return makeIsoDate(springOfSophomore, 6, 15)
		case 'sept1Junior':
			return makeIsoDate(springOfSophomore, 9, 1)
		case 'jan1Sophomore':
			return makeIsoDate(springOfSophomore, 1, 1)
		case 'fewLimits':
			return null
	}
}

export type ContactLookup = {
	rule: ContactRule
	/** null when the level has few limits. */
	date: IsoDate | null
}

export function lookupContactDate(division: Division, sport: RuleSport, gradYear: number | null | undefined): ContactLookup | null {
	const rule = findContactRule(division, sport)
	if (!rule) return null
	if (rule.kind === 'fewLimits') return { rule, date: null }
	if (gradYear == null || !Number.isInteger(gradYear)) return null
	return { rule, date: firstContactDate(rule.kind, gradYear) }
}

const SPORT_ALIASES: ReadonlyArray<[RegExp, RuleSport]> = [
	[/football/i, 'football'],
	[/women.?s.*basketball|basketball.*women|girls.*basketball/i, 'womens_basketball'],
	[/men.?s.*basketball|basketball.*men|boys.*basketball/i, 'mens_basketball'],
	[/softball/i, 'softball'],
	[/baseball/i, 'baseball'],
	[/women.?s.*lacrosse|lacrosse.*women|girls.*lacrosse/i, 'womens_lacrosse'],
	[/men.?s.*lacrosse|lacrosse.*men|boys.*lacrosse/i, 'mens_lacrosse'],
	[/women.?s.*hockey|hockey.*women|girls.*hockey/i, 'other'],
	[/men.?s.*hockey|hockey.*men|boys.*hockey/i, 'mens_ice_hockey'],
	[/volleyball/i, 'volleyball'],
	[/soccer/i, 'soccer'],
	[/track|cross.?country/i, 'track_cross_country'],
	[/swim|diving/i, 'swimming_diving'],
]

/**
 * Map a free-text sport name from the athlete profile to a rule sport.
 * Basketball, lacrosse and hockey without men's or women's stay unknown (null) so the
 * athlete picks the right row themselves.
 */
export function ruleSportFromName(name: string | null | undefined): RuleSport | null {
	if (!name) return null
	const trimmed = name.trim()
	if (!trimmed) return null
	for (const [re, sport] of SPORT_ALIASES) {
		if (re.test(trimmed)) return sport
	}
	if (/basketball|lacrosse|hockey/i.test(trimmed)) return null
	return 'other'
}
