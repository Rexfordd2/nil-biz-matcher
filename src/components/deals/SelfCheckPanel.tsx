import type { DealLogEntry, DealReviewStatus, DealSelfCheck, SelfCheckAnswer } from '../../types'
import {
	REVIEW_STATUSES,
	REVIEW_STATUS_LABELS,
	SELF_CHECK_ANSWER_LABELS,
	SELF_CHECK_QUESTIONS,
	readReviewStatus,
	readSelfCheck,
	summarizeSelfCheck,
} from '../../lib/compliance/selfCheck'

type Props = {
	deal: DealLogEntry
	onChange: (d: DealLogEntry) => void
	disabled?: boolean
}

export default function SelfCheckPanel({ deal, onChange, disabled }: Props) {
	const check = readSelfCheck(deal.selfCheck)
	const summary = summarizeSelfCheck(deal.selfCheck)
	const review = readReviewStatus(deal.reviewStatus)

	function setAnswer(key: keyof DealSelfCheck, value: string) {
		const next: DealSelfCheck = { ...check }
		if (value) next[key] = value as SelfCheckAnswer
		else delete next[key]
		onChange({ ...deal, selfCheck: next })
	}

	return (
		<div className="rounded-md border border-border bg-surface p-3 space-y-3" data-testid="deal-self-check">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div>
					<div className="eyebrow">Before you submit</div>
					<div className="font-serif text-base font-semibold text-slate-900">Deal self-check</div>
				</div>
				<span className="text-xs text-slate-600">
					{summary.answered} of {summary.total} answered
				</span>
			</div>
			<ol className="space-y-3">
				{SELF_CHECK_QUESTIONS.map((q, i) => {
					const answer = check[q.key]
					const flagged = summary.warnings.some(w => w.key === q.key)
					return (
						<li key={q.key} className="space-y-1">
							<label className="flex flex-col gap-1 font-normal">
								<span className="text-sm text-slate-900">
									{i + 1}. {q.question}
								</span>
								<select
									value={answer ?? ''}
									onChange={e => setAnswer(q.key, e.target.value)}
									disabled={disabled}
									className="ui-input max-w-[200px]"
								>
									<option value="">Choose</option>
									<option value="yes">{SELF_CHECK_ANSWER_LABELS.yes}</option>
									<option value="no">{SELF_CHECK_ANSWER_LABELS.no}</option>
									<option value="unsure">{SELF_CHECK_ANSWER_LABELS.unsure}</option>
									{q.allowNa && <option value="na">{SELF_CHECK_ANSWER_LABELS.na}</option>}
								</select>
							</label>
							{flagged && (
								<p className="text-xs text-brand-oxblood border-l-2 border-brand-oxblood/60 pl-2" role="note">
									{q.warning}
								</p>
							)}
						</li>
					)
				})}
			</ol>
			<div className="rule-double" />
			<label className="flex flex-col gap-1">
				<span>Review status</span>
				<select
					value={review}
					onChange={e => onChange({ ...deal, reviewStatus: e.target.value as DealReviewStatus })}
					disabled={disabled}
					className="ui-input max-w-[220px]"
					data-testid="deal-review-status"
				>
					{REVIEW_STATUSES.map(s => (
						<option key={s} value={s}>
							{REVIEW_STATUS_LABELS[s]}
						</option>
					))}
				</select>
			</label>
			{(review === 'not_cleared' || review === 'needs_changes') && (
				<p className="text-xs text-brand-oxblood">
					{review === 'not_cleared'
						? 'A deal that is not cleared can be appealed. Ask your compliance office how to appeal and by when.'
						: 'Make the changes asked for and submit again. If you disagree, ask your compliance office about your right to appeal.'}
				</p>
			)}
			<p className="text-xs text-slate-600">
				You have the right to appeal a decision on your deal. Your compliance office can explain how and by when.
			</p>
		</div>
	)
}
