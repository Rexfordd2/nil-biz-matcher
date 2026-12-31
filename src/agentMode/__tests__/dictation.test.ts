import { describe, expect, it } from 'vitest'
import { joinTranscript, mergeDictation, speechRecognitionCtor } from '../dictation'

const results = (...lines: string[]) => lines.map(transcript => [{ transcript }])

describe('dictation helpers', () => {
	it('joins what was heard', () => {
		expect(joinTranscript(results(' open my ', 'deals  please'))).toBe('open my deals please')
		expect(joinTranscript(results('', '  '))).toBe('')
	})

	it('adds dictated words after typed words, within the limit', () => {
		expect(mergeDictation('Show', 'my deals', 100)).toBe('Show my deals')
		expect(mergeDictation('  ', 'my deals', 100)).toBe('my deals')
		expect(mergeDictation('typed', '', 100)).toBe('typed')
		expect(mergeDictation('abc', 'defgh', 6)).toBe('abc de')
	})

	it('finds the browser speech recognizer, prefixed or not', () => {
		class Rec {}
		expect(speechRecognitionCtor({ webkitSpeechRecognition: Rec })).toBe(Rec)
		expect(speechRecognitionCtor({ SpeechRecognition: Rec })).toBe(Rec)
		expect(speechRecognitionCtor({})).toBeNull()
		expect(speechRecognitionCtor(undefined)).toBeNull()
	})
})
