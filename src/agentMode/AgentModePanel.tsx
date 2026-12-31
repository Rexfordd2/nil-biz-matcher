import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { navigate } from '../routes/RootRouter'
import { AGENT_MODE_GOAL_MAX_CHARS, AGENT_MODE_MAX_STEPS, switchIsOn } from './config'
import { executeAgentAction, highlightTarget } from './executor'
import { goalIdeasForPath, tourIndexForPath, tourStops } from './guide'
import type { HistoryEntry, PlannedStep } from './schema'
import { buildPageSnapshot } from './snapshot'
import { mergeDictation, useDictation } from './dictation'

type StepLine = { id: number; text: string; tone: 'info' | 'done' | 'stop' }
type Pending = { step: PlannedStep; resolve: (allowed: boolean) => void }

/** Build-time switch for the button. AgentModeGate also asks the server. */
export function agentModeButtonEnabled(env: Record<string, unknown> = import.meta.env): boolean {
	return switchIsOn(env.VITE_AGENT_MODE_ENABLED)
}

const wantsTour = (text: string) =>
	/^\s*(give me a |take the |start the |start a )?tour\b|show me around|guide me/i.test(text)

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

function usePathname(): string {
	const [pathname, setPathname] = useState(() => window.location.pathname)
	useEffect(() => {
		const update = () => setPathname(window.location.pathname)
		window.addEventListener('popstate', update)
		const timer = window.setInterval(update, 500)
		return () => {
			window.removeEventListener('popstate', update)
			window.clearInterval(timer)
		}
	}, [])
	return pathname
}

function useAccessToken(): () => Promise<string | null> {
	return useCallback(async () => {
		if (!supabase) return null
		const { data, error } = await supabase.auth.getSession()
		if (error) return null
		return data.session?.access_token ?? null
	}, [])
}

function useSignedIn(): boolean {
	const [signedIn, setSignedIn] = useState(false)
	useEffect(() => {
		if (!supabase) return
		let alive = true
		void supabase.auth.getSession().then(({ data }) => {
			if (alive) setSignedIn(Boolean(data.session))
		})
		const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)))
		return () => {
			alive = false
			data.subscription.unsubscribe()
		}
	}, [])
	return signedIn
}

/**
 * Agent mode: the athlete types a goal and the agent works NIL Roster's own
 * screens one step at a time while they watch. It asks before anything that
 * saves or changes something, and it never presses send, submit, sign,
 * accept, pay, share, connect or delete: it points at that button and the
 * athlete presses it. The athlete can press Stop at any time. Shows only
 * inside /app, for a signed-in athlete. AgentModeGate loads it only when
 * VITE_AGENT_MODE_ENABLED or the server's AGENT_MODE_ENABLED is "true", and
 * the server refuses steps unless AGENT_MODE_ENABLED is "true".
 */
export default function AgentModePanel() {
	const pathname = usePathname()
	const signedIn = useSignedIn()
	if (!signedIn) return null
	if (!(pathname === '/app' || pathname.startsWith('/app/'))) return null
	return <AgentModePanelInner pathname={pathname} />
}

function Chip({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
	return (
		<button
			type="button"
			onClick={onPress}
			disabled={disabled}
			className="min-h-11 rounded-full border border-brand-brass/50 bg-surface px-3 text-left text-xs text-slate-800 hover:bg-mid disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-brass"
		>
			{label}
		</button>
	)
}

function AgentModePanelInner({ pathname }: { pathname: string }) {
	const pathnameRef = useRef(pathname)
	const getToken = useAccessToken()
	const [open, setOpen] = useState(false)
	const [goal, setGoal] = useState('')
	const [running, setRunning] = useState(false)
	const [lines, setLines] = useState<StepLine[]>([])
	const [pending, setPending] = useState<Pending | null>(null)
	const [nextIdeas, setNextIdeas] = useState<string[]>([])
	const [tourIndex, setTourIndex] = useState<number | null>(null)
	const stops = useMemo(() => tourStops(), [])
	const pageIdeas = useMemo(() => goalIdeasForPath(pathname), [pathname])
	const stopRef = useRef(false)
	const pendingRef = useRef<Pending | null>(null)
	const lineId = useRef(0)
	const typedBeforeDictation = useRef('')
	const dictation = useDictation(heard => setGoal(mergeDictation(typedBeforeDictation.current, heard, AGENT_MODE_GOAL_MAX_CHARS)))
	const goalBoxRef = useRef<HTMLTextAreaElement | null>(null)
	const pressMic = () => {
		if (dictation.listening) {
			dictation.stop()
			return
		}
		if (!dictation.supported) {
			goalBoxRef.current?.focus()
		}
		typedBeforeDictation.current = goal
		dictation.start()
	}

	useEffect(() => {
		pathnameRef.current = pathname
	}, [pathname])

	const addLine = useCallback((text: string, tone: StepLine['tone'] = 'info') => {
		lineId.current += 1
		const id = lineId.current
		setLines(current => [...current, { id, text, tone }])
	}, [])

	const waitForPath = useCallback(async (path: string) => {
		const target = path.split(/[?#]/)[0]
		for (let i = 0; i < 40 && !stopRef.current; i += 1) {
			if (window.location.pathname === target) break
			await sleep(150)
		}
		await sleep(700)
	}, [])

	const askApproval = useCallback(
		(step: PlannedStep) =>
			new Promise<boolean>(resolve => {
				const next = { step, resolve }
				pendingRef.current = next
				setPending(next)
			}),
		[],
	)

	const stop = useCallback(() => {
		stopRef.current = true
		pendingRef.current?.resolve(false)
		pendingRef.current = null
		setPending(null)
	}, [])

	const run = useCallback(
		async (goalText?: string) => {
			const trimmed = (goalText ?? goal).trim()
			if (!trimmed || running) return
			if (goalText !== undefined) setGoal(trimmed)
			stopRef.current = false
			setRunning(true)
			setTourIndex(null)
			setNextIdeas([])
			setLines([])
			const history: HistoryEntry[] = []
			try {
				for (let stepIndex = 0; stepIndex < AGENT_MODE_MAX_STEPS; stepIndex += 1) {
					if (stopRef.current) {
						addLine('You stopped Agent mode.', 'stop')
						return
					}
					const token = await getToken()
					if (!token) {
						addLine('Sign in again to use Agent mode.', 'stop')
						return
					}
					const snapshot = buildPageSnapshot(document)
					const response = await fetch('/api/agent-mode/step', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
						body: JSON.stringify({ goal: trimmed, snapshot, history, stepIndex }),
					})
					const data = (await response.json().catch(() => ({}))) as { step?: PlannedStep; error?: string }
					if (!response.ok || !data.step) {
						addLine(data.error ?? "Agent mode isn't available right now.", 'stop')
						return
					}
					if (stopRef.current) {
						addLine('You stopped Agent mode.', 'stop')
						return
					}
					const { step } = data
					const { action } = step
					if (action.kind === 'done' || action.kind === 'ask_user') {
						addLine(action.message ?? action.explanation, action.kind === 'done' ? 'done' : 'stop')
						if (step.suggestions?.length) setNextIdeas(step.suggestions)
						return
					}

					if (step.handOff) {
						// Point at the athlete's own step and stop. Never pressed for them.
						highlightTarget(document, action.ref)
						addLine(step.handOffReason ?? 'That step is yours to press, so I stopped here.', 'done')
						addLine('Read it over, and press it yourself when you are ready.', 'done')
						return
					}

					addLine(action.explanation)
					const clear = highlightTarget(document, action.ref)
					if (step.requiresApproval) {
						const allowed = await askApproval(step)
						pendingRef.current = null
						setPending(null)
						if (!allowed) {
							clear?.()
							addLine(stopRef.current ? 'You stopped Agent mode.' : 'You said no, so I stopped there.', 'stop')
							return
						}
					} else {
						await sleep(600)
					}
					clear?.()
					if (stopRef.current) {
						addLine('You stopped Agent mode.', 'stop')
						return
					}

					const result = executeAgentAction(action, { navigate: path => navigate(path) })
					history.push({ explanation: action.explanation.slice(0, 240), outcome: result.outcome.slice(0, 240) })
					if (!result.ok) {
						addLine(result.outcome, 'stop')
						return
					}
					if (result.navigatedTo) await waitForPath(result.navigatedTo)
					else await sleep(500)
				}
				addLine(`I reached the ${AGENT_MODE_MAX_STEPS}-step limit and stopped.`, 'stop')
			} catch {
				addLine('Something went wrong, so I stopped. Nothing else was changed.', 'stop')
			} finally {
				setRunning(false)
				setPending(null)
			}
		},
		[addLine, askApproval, getToken, goal, running, waitForPath],
	)

	const goToStop = useCallback(
		(index: number) => {
			const next = stops[index]
			if (!next) return
			setTourIndex(index)
			if (pathnameRef.current !== next.path) navigate(next.path)
		},
		[stops],
	)

	const startTour = useCallback(() => {
		if (!stops.length) return
		setLines([])
		setNextIdeas([])
		const here = tourIndexForPath(pathnameRef.current, stops)
		goToStop(here >= 0 ? here : 0)
	}, [goToStop, stops])

	const tourStop = tourIndex !== null ? stops[tourIndex] : null
	const ideas = nextIdeas.length ? nextIdeas : pageIdeas

	return (
		<div data-agent-ignore data-testid="agent-mode" className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-50 flex flex-col items-end gap-3 md:bottom-6 md:right-6">
			{open ? (
				<section
					aria-label="Agent mode"
					className="w-[min(92vw,380px)] max-h-[80vh] overflow-y-auto rounded-lg border border-brand-brass/40 bg-surface p-4 text-slate-900 shadow-paper"
				>
					<div className="flex items-center justify-between gap-2">
						<p className="eyebrow">Agent mode</p>
						<button
							type="button"
							onClick={() => {
								stop()
								setTourIndex(null)
								setOpen(false)
							}}
							className="inline-flex min-h-11 items-center rounded-sm px-2 text-xs text-slate-600 hover:text-slate-900"
						>
							Close
						</button>
					</div>
					<p className="mt-1 text-xs text-slate-600">
						Tell me what to do in NIL Roster. I&apos;ll work the screens while you watch and ask before anything
						saves. I never send, sign, submit, accept or pay for you: I&apos;ll point to that button so you can
						press it yourself.
					</p>
					<form
						className="mt-3 flex flex-col gap-2"
						onSubmit={event => {
							event.preventDefault()
							if (wantsTour(goal)) startTour()
							else void run()
						}}
					>
						<label htmlFor="agent-mode-goal" className="sr-only">
							Goal
						</label>
						<div className="flex items-start gap-2">
						<textarea
							ref={goalBoxRef}
							id="agent-mode-goal"
							value={goal}
							maxLength={AGENT_MODE_GOAL_MAX_CHARS}
							onChange={event => setGoal(event.target.value)}
							disabled={running}
							rows={2}
							placeholder="e.g. Open my deals and show what is due next"
							className="w-full resize-none rounded-md border border-slate-300 bg-white p-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-brass"
						/>
						<button
							type="button"
							onClick={pressMic}
							disabled={running}
							aria-pressed={dictation.listening}
							aria-label={dictation.listening ? 'Stop dictation' : 'Speak your goal'}
							className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-white disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-brass ${
								dictation.listening ? 'animate-pulse border-brand-oxblood bg-brand-oxblood' : 'border-brand-brass bg-brand-navy'
							}`}
						>
							<svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
								<rect x="9" y="3" width="6" height="11" rx="3" />
								<path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
							</svg>
						</button>
						</div>
						{dictation.listening ? (
							<p aria-live="polite" className="text-xs text-brand-oxblood">Listening… tap the mic again when you&apos;re done.</p>
						) : dictation.problem === 'blocked' ? (
							<p aria-live="polite" className="text-xs text-slate-600">The microphone is blocked for this site. Allow it in your browser settings, or tap the mic on your keyboard.</p>
						) : dictation.problem === 'unsupported' ? (
							<p aria-live="polite" className="text-xs text-slate-600">This browser can&apos;t listen here. Tap the mic on your keyboard to speak instead.</p>
						) : dictation.problem === 'failed' ? (
							<p aria-live="polite" className="text-xs text-slate-600">I couldn&apos;t hear that. Try the mic again, or tap the mic on your keyboard.</p>
						) : null}
						{running ? (
							<button type="button" onClick={stop} className="min-h-11 rounded-md bg-brand-oxblood px-3 text-sm font-semibold text-white">
								Stop
							</button>
						) : (
							<button
								type="submit"
								disabled={!goal.trim()}
								className="min-h-11 rounded-md bg-brand-navy px-3 text-sm font-semibold text-white disabled:opacity-50"
							>
								Start
							</button>
						)}
					</form>

					{tourStop ? (
						<div aria-label="Tour" className="mt-3 rounded-md border border-slate-200 bg-mid p-3">
							<p className="text-[10px] uppercase tracking-wider text-slate-600">
								Tour {(tourIndex ?? 0) + 1} of {stops.length}
							</p>
							<p className="mt-1 font-serif text-base text-slate-900">{tourStop.label}</p>
							<p className="mt-1 text-sm text-slate-700">{tourStop.detail}</p>
							{tourStop.ideas.length ? (
								<>
									<p className="mt-2 text-xs text-slate-600">Try here:</p>
									<div className="mt-1 flex flex-wrap gap-2">
										{tourStop.ideas.map(idea => (
											<Chip key={idea} label={idea} onPress={() => void run(idea)} />
										))}
									</div>
								</>
							) : null}
							<div className="mt-3 flex gap-2">
								<button
									type="button"
									onClick={() => goToStop((tourIndex ?? 0) - 1)}
									disabled={!tourIndex}
									className="min-h-11 flex-1 rounded-md border border-slate-300 px-3 text-sm disabled:opacity-40"
								>
									Back
								</button>
								{(tourIndex ?? 0) + 1 < stops.length ? (
									<button
										type="button"
										onClick={() => goToStop((tourIndex ?? 0) + 1)}
										className="min-h-11 flex-1 rounded-md bg-brand-navy px-3 text-sm font-semibold text-white"
									>
										Next
									</button>
								) : null}
								<button
									type="button"
									onClick={() => setTourIndex(null)}
									className="min-h-11 flex-1 rounded-md border border-slate-300 px-3 text-sm"
								>
									End tour
								</button>
							</div>
						</div>
					) : !running && !pending ? (
						<div className="mt-3">
							<p className="text-xs text-slate-600">{nextIdeas.length ? 'What next?' : 'Try one:'}</p>
							<div className="mt-1 flex flex-wrap gap-2">
								{ideas.map(idea => (
									<Chip key={idea} label={idea} onPress={() => void run(idea)} />
								))}
								{stops.length ? <Chip label="Take the tour" onPress={startTour} /> : null}
							</div>
						</div>
					) : null}

					{pending ? (
						<div role="alertdialog" aria-label="Approve this step" className="mt-3 rounded-md border border-brand-brass/50 bg-mid p-3">
							<p className="text-sm">{pending.step.action.explanation}</p>
							{pending.step.approvalReason ? <p className="mt-1 text-xs text-slate-600">{pending.step.approvalReason}</p> : null}
							<div className="mt-2 flex gap-2">
								<button
									type="button"
									onClick={() => pending.resolve(true)}
									className="min-h-11 flex-1 rounded-md bg-brand-navy px-3 text-sm font-semibold text-white"
								>
									Allow
								</button>
								<button
									type="button"
									onClick={() => pending.resolve(false)}
									className="min-h-11 flex-1 rounded-md border border-slate-300 px-3 text-sm"
								>
									Cancel
								</button>
							</div>
						</div>
					) : null}

					{lines.length ? (
						<ol aria-live="polite" className="mt-3 max-h-56 space-y-1 overflow-y-auto text-sm">
							{lines.map((line, index) => (
								<li
									key={line.id}
									className={line.tone === 'done' ? 'text-brand-forest' : line.tone === 'stop' ? 'text-brand-oxblood' : 'text-slate-800'}
								>
									{index + 1}. {line.text}
								</li>
							))}
						</ol>
					) : null}
				</section>
			) : null}
			<button
				type="button"
				onClick={() => setOpen(value => !value)}
				aria-expanded={open}
				aria-label={open ? 'Close Agent mode' : running ? 'Agent working' : 'Open Agent mode'}
				title="Agent mode"
				className={`relative inline-flex h-14 w-14 items-center justify-center rounded-full border-2 border-brand-brass bg-brand-navy text-white shadow-glow shadow-lg transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-brass ${
					running ? 'animate-pulse' : ''
				}`}
			>
				{open ? (
					<svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
						<path d="M6 6l12 12M18 6L6 18" />
					</svg>
				) : (
					<svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
						<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
						<path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
					</svg>
				)}
			</button>
		</div>
	)
}
