import { useEffect, useMemo, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import Button from '../ui/Button'
import MinorsModeSwitch from './MinorsModeSwitch'
import { useFamilySettings } from '../../hooks/useFamilySettings'
import type { AthleteProfile } from '../../types'
import {
	buildFamilyBrief,
	FAMILY_BRIEF_NOTES_MAX,
	loadBriefNotes,
	saveBriefNotes,
} from '../../utils/familyBrief'

type Props = {
	athlete: AthleteProfile | null
	onOpenStateRules?: () => void
	onOpenAgentCheck?: () => void
}

function Section({ title, children, testId }: { title: string; children: React.ReactNode; testId?: string }) {
	return (
		<section className="space-y-2 break-inside-avoid" data-testid={testId}>
			<h3 className="font-serif text-lg font-semibold text-slate-900 border-b border-brand-brass/50 pb-1">{title}</h3>
			{children}
		</section>
	)
}

/**
 * Printable family brief: one or two pages a parent can keep.
 * Built on this device from the profile and local family settings; nothing is sent anywhere.
 */
export default function FamilyBrief({ athlete, onOpenStateRules, onOpenAgentCheck }: Props) {
	const [settings] = useFamilySettings()
	const brief = useMemo(() => buildFamilyBrief(athlete, settings), [athlete, settings])
	const [notes, setNotes] = useState<string>(() => loadBriefNotes())
	const printRef = useRef<HTMLDivElement>(null)
	const preparedOn = useMemo(() => new Date().toLocaleDateString(), [])

	useEffect(() => {
		saveBriefNotes(notes)
	}, [notes])

	const handlePrint = useReactToPrint({
		contentRef: printRef,
		documentTitle: `${brief.athleteName === 'Not set yet' ? 'Athlete' : brief.athleteName} - Family brief`,
	})

	return (
		<div className="space-y-6" data-testid="family-brief-page">
			<header className="space-y-2 no-print">
				<div className="eyebrow">Reference desk · For parents and guardians</div>
				<h2 className="headline text-2xl">Family brief</h2>
				<p className="text-slate-700">
					A one or two page summary to print and keep: your athlete’s details, your state’s rules, the questions to ask an
					agent, the steps for under-18 athletes and the money basics, with room for your own decisions.
				</p>
				<div className="flex flex-wrap items-center gap-3">
					<Button onClick={handlePrint} data-testid="family-brief-print">Print or save as PDF</Button>
					<span className="text-sm text-slate-600">Opens the print dialog. Choose “Save as PDF” to download.</span>
				</div>
			</header>

			<section className="card space-y-3 no-print">
				<MinorsModeSwitch schoolLevel={athlete?.schoolLevel} compact />
				<div className="flex flex-wrap gap-2">
					{onOpenStateRules && <Button variant="secondary" onClick={onOpenStateRules} data-testid="family-brief-open-state">Change state</Button>}
					{onOpenAgentCheck && <Button variant="secondary" onClick={onOpenAgentCheck} data-testid="family-brief-open-agent">Run the agent check</Button>}
				</div>
			</section>

			<section className="card space-y-2 no-print">
				<label htmlFor="family-brief-notes" className="eyebrow block">Our decisions (optional, saved on this device)</label>
				<textarea
					id="family-brief-notes"
					data-testid="family-brief-notes"
					className="ui-input min-h-28"
					maxLength={FAMILY_BRIEF_NOTES_MAX}
					value={notes}
					onChange={(e) => setNotes(e.target.value)}
					placeholder="For example: we only sign deals we have both read; payments go to the shared account; we review every quarter."
				/>
			</section>

			<div ref={printRef} className="card card-ruled bg-surface text-slate-900 space-y-5 print:shadow-none" data-testid="family-brief">
				<div className="text-center space-y-1">
					<div className="eyebrow">NIL Roster · Family brief</div>
					<div className="font-serif text-3xl font-semibold" data-testid="family-brief-name">{brief.athleteName}</div>
					<div className="text-sm text-slate-700">Prepared {preparedOn}</div>
				</div>
				<div className="rule-double" aria-hidden="true" />

				<dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm break-inside-avoid" data-testid="family-brief-facts">
					<div><dt className="eyebrow">Sport</dt><dd>{brief.sport}</dd></div>
					<div><dt className="eyebrow">School level</dt><dd>{brief.schoolLevel}</dd></div>
					<div><dt className="eyebrow">State</dt><dd>{brief.stateName}</dd></div>
					<div><dt className="eyebrow">Under 18</dt><dd>{brief.minorsMode ? 'Yes (guardian steps apply)' : 'No'}</dd></div>
				</dl>

				<Section title="State high school NIL rule" testId="family-brief-state">
					<p className="text-sm"><span className="font-semibold">{brief.stateStatus}.</span> {brief.stateSummary}</p>
					<p className="text-xs text-slate-600">Check with your state association and athletic director. Rules checked on {brief.stateRulesCheckedOn}.</p>
				</Section>

				{brief.minorsMode && (
					<Section title="Steps for an athlete under 18" testId="family-brief-minors">
						<ul className="list-disc pl-5 space-y-1 text-sm">
							{brief.minorSteps.map((s) => <li key={s}>{s}</li>)}
						</ul>
					</Section>
				)}

				<Section title="Questions to ask an agent or adviser before signing" testId="family-brief-agent">
					<ol className="list-decimal pl-5 space-y-1 text-sm">
						{brief.agentQuestions.map((q) => <li key={q}>{q}</li>)}
					</ol>
					{brief.agentNotes.map((n) => <p key={n} className="text-xs text-slate-700">{n}</p>)}
					<p className="text-xs text-slate-600">Checked on {brief.agentRulesCheckedOn}.</p>
				</Section>

				<Section title="Money basics" testId="family-brief-money">
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
						{brief.moneyBasics.map((m) => (
							<div key={m.title} className="break-inside-avoid">
								<div className="font-semibold">{m.title}</div>
								<ul className="list-disc pl-5">
									{m.points.map((p) => <li key={p}>{p}</li>)}
								</ul>
							</div>
						))}
					</div>
					<p className="text-sm"><span className="font-semibold">Estimated tax dates:</span> {brief.taxDates.join(', ')}.</p>
				</Section>

				<Section title="Our decisions" testId="family-brief-decisions">
					{notes.trim() && <p className="text-sm whitespace-pre-wrap" data-testid="family-brief-notes-print">{notes.trim()}</p>}
					<div className="space-y-6 pt-2" aria-hidden="true">
						{[0, 1, 2, 3, 4].map((i) => <div key={i} className="border-b border-slate-300 h-4" />)}
					</div>
				</Section>

				<div className="rule-double" aria-hidden="true" />
				<p className="text-[11px] text-slate-600 text-center">
					Educational summary only. Not legal, tax or financial advice. Have a qualified professional review contracts and taxes.
				</p>
			</div>
		</div>
	)
}
