import { Caution, DeskSection } from './DeskParts'
import { COMMITMENT_CHECKLIST, SIGNING_NOTE, checklistProgress } from '../../recruiting/desk/visits'

type Props = {
	checked: Record<string, boolean>
	onToggle: (itemId: string, checked: boolean) => void
}

export default function DeskChecklist({ checked, onToggle }: Props) {
	const { done, total } = checklistProgress(checked)
	return (
		<DeskSection
			id="desk-checklist"
			eyebrow="Before you commit"
			title="Commitment checklist"
			testId="desk-checklist"
			actions={
				<span className="badge bg-mid text-slate-700 ring-1 ring-border" data-testid="desk-checklist-progress">
					{done} of {total} done
				</span>
			}
		>
			<Caution>{SIGNING_NOTE}</Caution>
			<ul className="space-y-2">
				{COMMITMENT_CHECKLIST.map(item => {
					const inputId = `check-${item.id}`
					return (
						<li key={item.id} className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3">
							<input
								id={inputId}
								type="checkbox"
								className="mt-1 h-5 w-5 shrink-0 accent-[#0E2347]"
								checked={!!checked[item.id]}
								onChange={e => onToggle(item.id, e.target.checked)}
							/>
							<label htmlFor={inputId} className="text-sm font-normal text-slate-800">
								<span className="font-semibold">{item.label}</span>
								{item.detail && <span className="block text-slate-600">{item.detail}</span>}
							</label>
						</li>
					)
				})}
			</ul>
		</DeskSection>
	)
}
