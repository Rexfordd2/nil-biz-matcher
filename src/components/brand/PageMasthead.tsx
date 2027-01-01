import type { AppDestination } from '../../routes/appRoutes'

type MastheadCopy = { numeral: string; name: string; line: string }

const COPY: Record<AppDestination, MastheadCopy> = {
	today: { numeral: 'I', name: 'Today', line: 'Your plays, targets and next steps.' },
	passport: { numeral: 'II', name: 'Athlete Passport', line: 'The record coaches, brands and family see.' },
	recruiting: { numeral: 'III', name: 'Recruiting', line: 'Find programs that fit and keep your board in order.' },
	network: { numeral: 'IV', name: 'Network', line: 'The people in your corner.' },
	opportunities: { numeral: 'V', name: 'Opportunities', line: 'Businesses, deals and events in one ledger.' },
	career: { numeral: 'VI', name: 'Career Studio', line: 'Your story beyond the game.' },
	team: { numeral: 'VII', name: 'Team Hub', line: 'Tools for athletes, parents, coaches, recruiters, managers and admins.' },
	learn: { numeral: 'VIII', name: 'Learn & Support', line: 'Rules, guides and trusted help.' },
	settings: { numeral: 'IX', name: 'Settings', line: 'Account, privacy and connected apps.' },
}

type Props = {
	destination: AppDestination
	/** Injected for tests; defaults to now. */
	now?: Date
}

/**
 * Catalog-style heading shown above every destination: a section numeral and name
 * in small caps, plus one line on what the section is for. Today also shows the date
 * set large in the serif, like the masthead of a daily paper.
 */
export default function PageMasthead({ destination, now }: Props) {
	const copy = COPY[destination]
	if (!copy) return null
	const date = (now ?? new Date()).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
	return (
		<div className="space-y-1.5" data-testid="page-masthead">
			<div className="eyebrow">
				<span aria-hidden="true">§ {copy.numeral} · </span>
				{copy.name}
			</div>
			{destination === 'today' && (
				<div className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900" data-testid="page-masthead-date">
					{date}
				</div>
			)}
			<p className="text-sm text-slate-600">{copy.line}</p>
		</div>
	)
}
