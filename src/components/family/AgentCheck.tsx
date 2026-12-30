import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import Button from '../ui/Button'
import MinorsModeSwitch from './MinorsModeSwitch'
import { useFamilySettings } from '../../hooks/useFamilySettings'
import { isMinorsModeOn } from '../../utils/familySettings'
import {
	AGENT_CHECK_DISCLAIMER,
	AGENT_REGISTRATION_NOTE,
	FEDERAL_FEE_CAP_NOTE,
	RULES_CHECKED_ON,
	type AgentAnswer,
} from '../../data/agentCheck'
import {
	type AgentCheckAnswers,
	isFlagged,
	levelLabel,
	loadAgentAnswers,
	saveAgentAnswers,
	scoreAgentCheck,
} from '../../utils/agentCheck'

type Props = {
	schoolLevel?: string | null
	onOpenStateRules?: () => void
	onOpenFamilyBrief?: () => void
}

const ANSWERS: Array<{ value: AgentAnswer; label: string }> = [
	{ value: 'yes', label: 'Yes' },
	{ value: 'no', label: 'No' },
	{ value: 'unsure', label: 'Not sure' },
]

/** Agent and adviser check with contract red flags. Answers stay on this device. */
export default function AgentCheck({ schoolLevel, onOpenStateRules, onOpenFamilyBrief }: Props) {
	const [settings] = useFamilySettings()
	const minorsMode = isMinorsModeOn(settings, schoolLevel)
	const [answers, setAnswers] = useState<AgentCheckAnswers>(() => loadAgentAnswers())

	useEffect(() => {
		saveAgentAnswers(answers)
	}, [answers])

	const result = useMemo(() => scoreAgentCheck(answers, minorsMode), [answers, minorsMode])
	const total = result.items.length

	function setAnswer(id: string, value: AgentAnswer) {
		setAnswers((prev) => ({ ...prev, [id]: value }))
	}

	const levelTone =
		result.answered === 0
			? 'border-border bg-mid/40 text-slate-800'
			: result.level === 'stop'
				? 'border-brand-oxblood/40 bg-brand-oxblood/5 text-brand-oxblood'
				: result.level === 'caution'
					? 'border-brand-brass/60 bg-brand-brass/10 text-brand-brassDeep'
					: 'border-brand-forest/40 bg-brand-forest/5 text-brand-forest'

	return (
		<div className="space-y-6" data-testid="agent-check">
			<header className="space-y-2">
				<div className="eyebrow">Reference desk · Before you sign</div>
				<h2 className="headline text-2xl">Agent and adviser check</h2>
				<p className="text-slate-700">
					Answer each question about the agent or adviser and their contract. You get a count of red flags and
					the questions to ask before you sign.
				</p>
				<div className="rule-double" aria-hidden="true" />
			</header>

			<section className="card card-ruled space-y-3" data-testid="agent-check-notes">
				<div>
					<div className="eyebrow">Registration</div>
					<p className="text-sm text-slate-800 mt-1">{AGENT_REGISTRATION_NOTE}</p>
				</div>
				<div>
					<div className="flex items-center gap-2">
						<div className="eyebrow">Agent fees</div>
						<span className="badge bg-brand-brass/15 text-brand-brassDeep ring-1 ring-brand-brass/40" data-testid="agent-fee-cap-status">
							{FEDERAL_FEE_CAP_NOTE.status}
						</span>
					</div>
					<p className="text-sm text-slate-800 mt-1">{FEDERAL_FEE_CAP_NOTE.text}</p>
				</div>
			</section>

			<section className="card space-y-3">
				<MinorsModeSwitch schoolLevel={schoolLevel} compact />
			</section>

			<section className="card space-y-1" aria-labelledby="agent-check-questions">
				<h3 id="agent-check-questions" className="headline text-xl mb-2">The questions</h3>
				<ol className="divide-y divide-border">
					{result.items.map((item, index) => {
						const answer = answers[item.id]
						const flagged = isFlagged(item, answer)
						return (
							<li key={item.id} className="py-4 space-y-2" data-testid={`agent-item-${item.id}`}>
								<div className="flex gap-3">
									<span className="font-serif text-brand-brassDeep w-6 shrink-0">{index + 1}.</span>
									<div className="space-y-2 min-w-0">
										<p className="font-medium text-slate-900" id={`agent-q-${item.id}`}>{item.question}</p>
										<div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={`agent-q-${item.id}`}>
											{ANSWERS.map((a) => (
												<button
													key={a.value}
													type="button"
													role="radio"
													aria-checked={answer === a.value}
													data-testid={`agent-answer-${item.id}-${a.value}`}
													onClick={() => setAnswer(item.id, a.value)}
													className={clsx(
														'px-3 py-1.5 min-h-9 rounded-md text-sm border',
														answer === a.value
															? 'bg-brand-navy text-[#FBF7EE] border-brand-navy'
															: 'bg-surface text-slate-800 border-slate-300 hover:border-brand-brass'
													)}
												>
													{a.label}
												</button>
											))}
										</div>
										{flagged && (
											<p className="text-sm text-brand-oxblood" data-testid={`agent-flag-${item.id}`}>
												<span className="font-semibold">Red flag.</span> {item.why}
											</p>
										)}
										{answer === 'unsure' && (
											<p className="text-sm text-slate-700">Find out before you sign. {item.why}</p>
										)}
									</div>
								</div>
							</li>
						)
					})}
				</ol>
			</section>

			<section className={clsx('rounded-xl border p-5 space-y-2', levelTone)} data-testid="agent-check-result" aria-live="polite">
				<div className="eyebrow !text-current">Your result</div>
				<p className="font-serif text-2xl" data-testid="agent-check-score">
					{result.flags.length} of {total} red flags
				</p>
				<p className="text-sm text-slate-800">
					{result.answered === 0
						? 'Answer the questions above to see your result.'
						: `${levelLabel(result.level)}. ${result.answered} of ${total} answered${result.unsure.length ? `, ${result.unsure.length} not sure` : ''}.`}
				</p>
			</section>

			<section className="card card-ruled space-y-3" data-testid="agent-check-questions-to-ask">
				<h3 className="headline text-xl">Questions to ask before you sign</h3>
				<p className="text-sm text-slate-600">Flagged and not-sure items come first. Ask for answers in writing.</p>
				<ol className="list-decimal pl-6 space-y-1.5 text-slate-800">
					{result.questionsToAsk.map((q) => (
						<li key={q}>{q}</li>
					))}
				</ol>
			</section>

			<div className="flex flex-wrap gap-2 no-print">
				{onOpenFamilyBrief && (
					<Button onClick={onOpenFamilyBrief} data-testid="agent-check-open-brief">Print the family brief</Button>
				)}
				{onOpenStateRules && (
					<Button variant="secondary" onClick={onOpenStateRules} data-testid="agent-check-open-state">
						Check state rules
					</Button>
				)}
				<Button variant="ghost" onClick={() => setAnswers({})} data-testid="agent-check-reset">
					Clear answers
				</Button>
			</div>

			<p className="text-xs text-slate-600">
				{AGENT_CHECK_DISCLAIMER} Rules checked on {RULES_CHECKED_ON}. Your answers are saved on this device only.
			</p>
		</div>
	)
}
