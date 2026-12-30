import { useEffect, useState } from 'react'
import {
	loadMoneyCourse,
	MONEY_COURSE_CODE,
	MONEY_COURSE_DISCLAIMER,
	MONEY_COURSE_TITLE,
	MONEY_LESSONS,
	moneyCourseProgress,
	type MoneyCourseState,
	saveMoneyCourse,
} from '../../utils/moneyCourse'
import { GUARDIAN_REVIEW_STEP } from '../../data/minorsMode'

/** "NIL 401 Money basics" course track, catalog style. Progress stays on this device. */
export default function MoneyCourse({ minorsMode }: { minorsMode?: boolean }) {
	const [state, setState] = useState<MoneyCourseState>(() => loadMoneyCourse())
	const [open, setOpen] = useState<string | null>(null)

	useEffect(() => {
		saveMoneyCourse(state)
	}, [state])

	const progress = moneyCourseProgress(state)

	return (
		<section className="card card-ruled space-y-4" data-testid="money-course">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<div>
					<div className="eyebrow">Course track · {MONEY_COURSE_CODE}</div>
					<h2 className="headline text-2xl">{MONEY_COURSE_TITLE}</h2>
				</div>
				<div className="text-sm text-slate-700" data-testid="money-course-progress">
					{progress.done} of {progress.total} lessons done
				</div>
			</div>
			<div className="rule-double" aria-hidden="true" />
			<ol className="divide-y divide-border">
				{MONEY_LESSONS.map((lesson) => {
					const expanded = open === lesson.id
					return (
						<li key={lesson.id} className="py-3" data-testid={`money-lesson-${lesson.id}`}>
							<div className="flex items-start gap-3">
								<input
									id={`money-done-${lesson.id}`}
									type="checkbox"
									className="mt-1.5 accent-brand-navy"
									checked={!!state[lesson.id]}
									onChange={(e) => setState((prev) => ({ ...prev, [lesson.id]: e.target.checked }))}
									data-testid={`money-done-${lesson.id}`}
									aria-label={`Mark ${lesson.title} done`}
								/>
								<div className="min-w-0 flex-1">
									<button
										type="button"
										className="w-full text-left"
										aria-expanded={expanded}
										onClick={() => setOpen(expanded ? null : lesson.id)}
										data-testid={`money-open-${lesson.id}`}
									>
										<span className="font-serif text-brand-brassDeep mr-2">{lesson.number}</span>
										<span className="font-serif text-lg text-slate-900">{lesson.title}</span>
										<span className="ml-2 text-xs text-slate-500">{lesson.minutes} min</span>
									</button>
									{expanded && (
										<div className="mt-2 space-y-2 text-sm text-slate-800">
											{lesson.body.map((p) => <p key={p}>{p}</p>)}
											<ul className="list-disc pl-5 space-y-1">
												{lesson.keyPoints.map((k) => <li key={k}>{k}</li>)}
												{minorsMode && <li>{GUARDIAN_REVIEW_STEP.label}</li>}
											</ul>
										</div>
									)}
								</div>
							</div>
						</li>
					)
				})}
			</ol>
			<p className="text-xs text-slate-600">{MONEY_COURSE_DISCLAIMER}</p>
		</section>
	)
}
