import { clsx } from 'clsx'
import type { DisclosureState, DisclosureStatus } from '../../lib/compliance/disclosure'

const STYLES: Record<DisclosureState, string> = {
	not_required: 'bg-mid text-slate-700 ring-1 ring-border',
	needs_date: 'bg-brand-brass/10 text-brand-brassDeep ring-1 ring-brand-brass/40',
	due: 'bg-brand-navy/10 text-brand-navy ring-1 ring-brand-navy/30',
	due_today: 'bg-brand-oxblood/10 text-brand-oxblood ring-1 ring-brand-oxblood/40',
	overdue: 'bg-brand-oxblood text-[#FBF7EE] ring-1 ring-brand-oxblood',
	reported: 'bg-brand-forest/10 text-brand-forest ring-1 ring-brand-forest/30',
}

export default function DisclosureChip({ status, className }: { status: DisclosureStatus | undefined; className?: string }) {
	if (!status) return null
	return (
		<span
			className={clsx('inline-flex items-center whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-semibold tracking-wide', STYLES[status.state], className)}
			data-state={status.state}
		>
			<span className="sr-only">NIL Go: </span>
			{status.label}
		</span>
	)
}
