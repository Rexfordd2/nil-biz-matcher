import { useEffect, useMemo, useState } from 'react'
import Button from '../ui/Button'
import { useFamilySettings } from '../../hooks/useFamilySettings'
import { isMinorsModeOn } from '../../utils/familySettings'
import {
	CHECK_WITH_ASSOCIATION,
	COMMON_HS_RULES,
	HS_NIL_STATUS_LABEL,
	RULES_CHECKED_ON,
	US_STATES,
} from '../../data/stateHighSchoolNil'
import {
	getStateNilView,
	hsBeforeYouSign,
	type HsChecklistState,
	loadHsChecklist,
	parseStateFromLocation,
	resolveStateCode,
	saveHsChecklist,
} from '../../utils/stateNil'

type Props = {
	schoolLevel?: string | null
	location?: string | null
	onOpenAgentCheck?: () => void
	onOpenFamilyBrief?: () => void
}

/** State high school NIL lookup with a before-you-sign checklist. */
export default function StateRulesLookup({ schoolLevel, location, onOpenAgentCheck, onOpenFamilyBrief }: Props) {
	const [settings, update] = useFamilySettings()
	const minorsMode = isMinorsModeOn(settings, schoolLevel)
	const code = resolveStateCode(settings.stateCode, location)
	const fromProfile = !settings.stateCode && Boolean(code) && code === parseStateFromLocation(location)
	const view = useMemo(() => getStateNilView(code), [code])
	const steps = useMemo(() => hsBeforeYouSign(minorsMode), [minorsMode])
	const [checks, setChecks] = useState<HsChecklistState>(() => loadHsChecklist())

	useEffect(() => {
		saveHsChecklist(checks)
	}, [checks])

	return (
		<div className="space-y-6" data-testid="state-rules">
			<header className="space-y-2">
				<div className="eyebrow">Reference desk · High school NIL</div>
				<h2 className="headline text-2xl">State rules lookup</h2>
				<p className="text-slate-700">
					Pick your state to see a short summary of its high school NIL rules and a checklist to finish before you sign.
				</p>
				<div className="rule-double" aria-hidden="true" />
			</header>

			<section className="card space-y-2">
				<label htmlFor="state-rules-select" className="eyebrow block">Your state</label>
				<select
					id="state-rules-select"
					data-testid="state-rules-select"
					className="ui-input max-w-sm"
					value={code ?? ''}
					onChange={(e) => update({ stateCode: e.target.value || null })}
				>
					<option value="">Choose a state</option>
					{US_STATES.map((s) => (
						<option key={s.code} value={s.code}>{s.name}</option>
					))}
				</select>
				{fromProfile && (
					<p className="text-xs text-slate-600" data-testid="state-rules-from-profile">Read from the location on your profile.</p>
				)}
			</section>

			<section className="card card-ruled space-y-3" data-testid="state-rules-summary">
				<div className="flex flex-wrap items-center gap-2">
					<h3 className="headline text-xl">{view.name ?? 'Across most states'}</h3>
					<span className="badge bg-brand-navy/10 text-brand-navy ring-1 ring-brand-navy/25" data-testid="state-rules-status">
						{view.entry ? HS_NIL_STATUS_LABEL[view.entry.status] : 'General rule'}
					</span>
				</div>
				{view.entry && <div className="text-sm text-slate-600">State association: {view.entry.association}</div>}
				<p className="text-slate-800" data-testid="state-rules-summary-text">{view.summary}</p>
				{view.code && !view.entry && (
					<p className="text-sm text-slate-700" data-testid="state-rules-no-entry">
						We don’t have a state-specific summary for {view.name} yet, so the general rule above is shown.
					</p>
				)}
				<p className="text-sm font-medium text-brand-oxblood" data-testid="state-rules-check">{CHECK_WITH_ASSOCIATION}</p>
				<p className="text-xs text-slate-600">Rules checked on {RULES_CHECKED_ON}. Educational only, not legal advice.</p>
			</section>

			<section className="card space-y-2">
				<h3 className="headline text-lg">Rules most states share</h3>
				<ul className="list-disc pl-6 space-y-1.5 text-slate-800">
					{COMMON_HS_RULES.map((r) => <li key={r}>{r}</li>)}
				</ul>
			</section>

			<section className="card space-y-3" data-testid="state-rules-checklist">
				<h3 className="headline text-lg">Before you sign (high school)</h3>
				<ul className="space-y-2 text-sm">
					{steps.map((step) => (
						<li key={step.id} className="flex items-start gap-2">
							<input
								id={`hs-check-${step.id}`}
								type="checkbox"
								className="mt-1 accent-brand-navy"
								checked={!!checks[step.id]}
								onChange={(e) => setChecks((prev) => ({ ...prev, [step.id]: e.target.checked }))}
								data-testid={`hs-check-${step.id}`}
							/>
							<label htmlFor={`hs-check-${step.id}`} className="text-slate-800">{step.label}</label>
						</li>
					))}
				</ul>
			</section>

			<div className="flex flex-wrap gap-2 no-print">
				{onOpenAgentCheck && (
					<Button variant="secondary" onClick={onOpenAgentCheck} data-testid="state-rules-open-agent">Check an agent</Button>
				)}
				{onOpenFamilyBrief && (
					<Button onClick={onOpenFamilyBrief} data-testid="state-rules-open-brief">Print the family brief</Button>
				)}
			</div>
		</div>
	)
}
