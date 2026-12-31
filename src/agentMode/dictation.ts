import { useCallback, useEffect, useRef, useState } from 'react'

/** The parts of the browser's speech recognition that dictation uses. */
type Recognition = {
	lang: string
	interimResults: boolean
	continuous: boolean
	onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
	onerror: ((event: { error?: string }) => void) | null
	onend: (() => void) | null
	start: () => void
	stop: () => void
}

type RecognitionCtor = new () => Recognition

export function speechRecognitionCtor(win: unknown = typeof window !== 'undefined' ? window : undefined): RecognitionCtor | null {
	const w = win as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor } | undefined
	return w?.SpeechRecognition ?? w?.webkitSpeechRecognition ?? null
}

/** Joins what was heard so far into one line of text. */
export function joinTranscript(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
	const parts: string[] = []
	for (let i = 0; i < results.length; i += 1) {
		const best = results[i]?.[0]?.transcript ?? ''
		if (best.trim()) parts.push(best.trim())
	}
	return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/** Puts dictated words after what was already typed, within the limit. */
export function mergeDictation(typed: string, heard: string, max: number): string {
	const base = typed.trim()
	const text = base && heard ? `${base} ${heard}` : base || heard
	return text.slice(0, max)
}

export type DictationProblem = 'blocked' | 'unsupported' | 'failed'

/**
 * Dictation for the Agent mode goal box. Speech is turned into text by the
 * browser's own speech service and lands in the box; NIL Roster keeps no
 * audio. Nothing starts until the athlete presses the mic, and the athlete
 * still presses Start themselves.
 */
export function useDictation(onText: (heard: string) => void) {
	const [listening, setListening] = useState(false)
	const [problem, setProblem] = useState<DictationProblem | null>(null)
	const recRef = useRef<Recognition | null>(null)
	const onTextRef = useRef(onText)
	onTextRef.current = onText
	const supported = speechRecognitionCtor() !== null

	const stop = useCallback(() => {
		recRef.current?.stop()
	}, [])

	const start = useCallback(() => {
		const Ctor = speechRecognitionCtor()
		if (!Ctor) {
			setProblem('unsupported')
			return
		}
		setProblem(null)
		try {
			const rec = new Ctor()
			rec.lang = (typeof navigator !== 'undefined' && navigator.language) || 'en-US'
			rec.interimResults = true
			rec.continuous = false
			rec.onresult = event => onTextRef.current(joinTranscript(event.results))
			rec.onerror = event => {
				setProblem(event?.error === 'not-allowed' || event?.error === 'service-not-allowed' ? 'blocked' : event?.error === 'no-speech' || event?.error === 'aborted' ? null : 'failed')
			}
			rec.onend = () => {
				recRef.current = null
				setListening(false)
			}
			recRef.current = rec
			rec.start()
			setListening(true)
		} catch {
			recRef.current = null
			setListening(false)
			setProblem('failed')
		}
	}, [])

	useEffect(() => () => recRef.current?.stop(), [])

	return { supported, listening, problem, start, stop }
}
