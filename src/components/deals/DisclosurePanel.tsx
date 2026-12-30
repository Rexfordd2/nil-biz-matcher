import type { DealLogEntry } from '../../types'
import { formatDate } from '../../lib/compliance/dates'
import type { DisclosureStatus } from '../../lib/compliance/disclosure'
import { formatUsd } from '../../lib/compliance/money'
import { NIL_GO_REPORTING_THRESHOLD_USD, RULES_CHECKED_LABEL } from '../../lib/compliance/nilRules'
import DisclosureChip from './DisclosureChip'

type Props = {
	deal: DealLogEntry
	status: DisclosureStatus | undefined
	onChange: (d: DealLogEntry) => void
	disabled?: boolean
	/** True when the athlete's profile says they are not in college. */
	notCollege?: boolean
}

function setOptional<K extends keyof DealLogEntry>(deal: DealLogEntry, key: K, value: DealLogEntry[K] | '' | undefined): DealLogEntry {
	const next = { ...deal }
	if (value === '' || value === undefined) delete next[key]
	else next[key] = value as DealLogEntry[K]
	return next
}

function explain(status: DisclosureStatus | undefined): string {
	if (!status) return ''
	const total = formatUsd(status.payerTotal12mo)
	const who = status.payerName || 'this payer'
	switch (status.state) {
		case 'not_required':
			return `${who}: ${total} in the last 12 months, under the ${formatUsd(NIL_GO_REPORTING_THRESHOLD_USD)} line. No NIL Go report needed yet.`
		case 'needs_date':
			return 'Add the date agreed (or a start date) so the deadline can be worked out.'
		case 'reported':
			return `${who}: ${total} in 12 months. Reported in NIL Go. Add new payments as they arrive; a payment after your report date restarts the clock.`
		default: {
			const why =
				status.triggerSource === 'payment'
					? 'a payment received'
					: status.triggerSource === 'payer_total'
						? 'another deal from this payer pushing the 12-month total over the line'
						: 'the date agreed'
			return `${who}: ${total} in 12 months, at or over the ${formatUsd(NIL_GO_REPORTING_THRESHOLD_USD)} line. Report in NIL Go by ${formatDate(status.dueDate)}, 5 business days after ${why} (${formatDate(status.triggerDate)}).`
		}
	}
}

export default function DisclosurePanel({ deal, status, onChange, disabled, notCollege }: Props) {
	return (
		<div className="rounded-md border border-border bg-surface p-3 space-y-3" data-testid="deal-disclosure-panel">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div>
					<div className="eyebrow">NIL Go</div>
					<div className="font-serif text-base font-semibold text-slate-900">Disclosure</div>
				</div>
				<DisclosureChip status={status} />
			</div>
			<p className="text-sm text-slate-700">{explain(status)}</p>
			{notCollege && (
				<p className="text-xs text-slate-600">
					NIL Go reporting is for Division I college athletes. High school rules are set by each state and school, so check yours.
				</p>
			)}
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
				<label className="flex flex-col gap-1">
					<span>Payer name</span>
					<input
						value={deal.payerName ?? ''}
						onChange={e => onChange(setOptional(deal, 'payerName', e.target.value))}
						disabled={disabled}
						className="ui-input"
						placeholder={deal.brandName || 'Who pays you'}
					/>
				</label>
				<label className="flex flex-col gap-1">
					<span>Date agreed</span>
					<input
						type="date"
						value={deal.agreedOn ?? ''}
						onChange={e => onChange(setOptional(deal, 'agreedOn', e.target.value))}
						disabled={disabled}
						className="ui-input"
					/>
				</label>
				<label className="flex flex-col gap-1">
					<span>Reported in NIL Go on</span>
					<input
						type="date"
						value={deal.disclosedToNilGoOn ?? ''}
						onChange={e => onChange(setOptional(deal, 'disclosedToNilGoOn', e.target.value))}
						disabled={disabled}
						className="ui-input"
					/>
				</label>
				<label className="flex flex-col gap-1">
					<span>Disclosure reference</span>
					<input
						value={deal.disclosureReference ?? ''}
						onChange={e => onChange(setOptional(deal, 'disclosureReference', e.target.value))}
						disabled={disabled}
						className="ui-input"
						placeholder="Confirmation number or note"
					/>
				</label>
			</div>
			<label className="inline-flex items-center gap-2 text-sm text-slate-700 font-normal">
				<input
					type="checkbox"
					checked={!!deal.payerOutsideUS}
					disabled={disabled}
					onChange={e => onChange(setOptional(deal, 'payerOutsideUS', e.target.checked ? true : undefined))}
				/>
				<span>Payer is outside the US (no 1099 expected)</span>
			</label>
			<p className="text-xs text-slate-600">
				Due dates count 5 business days and skip weekends only, not holidays. The $600 line adds up everything from one payer over the last 12 months. {RULES_CHECKED_LABEL}
			</p>
		</div>
	)
}
