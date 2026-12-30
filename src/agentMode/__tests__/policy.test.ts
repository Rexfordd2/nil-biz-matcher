import { describe, expect, it } from 'vitest'
import { agentPathAllowed, elementIsHandOff, fieldLooksSensitive, vetAgentAction } from '../policy'
import type { PageSnapshot } from '../schema'

const page: PageSnapshot = {
	path: '/app/opportunities/deals',
	title: 'NIL Roster',
	headings: ['Deals'],
	elements: [
		{ ref: 'e1', role: 'button', label: 'Send to coach' },
		{ ref: 'e2', role: 'button', label: 'Save deal' },
		{ ref: 'e3', role: 'button', label: 'Show details' },
		{ ref: 'e4', role: 'link', label: 'Recruiting Blast', path: '/app/recruiting/blast' },
		{ ref: 'e5', role: 'link', label: 'Brand site', path: 'external:example.com' },
		{ ref: 'e6', role: 'button', label: 'Continue', submits: true },
		{ ref: 'e7', role: 'button', label: 'Search', submits: true },
		{ ref: 'e8', role: 'textbox', label: 'Deal notes' },
		{ ref: 'e9', role: 'textbox', label: 'Password', inputType: 'password' },
		{ ref: 'e10', role: 'button', label: 'Sign out' },
		{ ref: 'e11', role: 'button', label: 'I agree to the terms' },
		{ ref: 'e12', role: 'button', label: 'Accept offer' },
		{ ref: 'e13', role: 'link', label: 'Settings', path: '/app/settings' },
		{ ref: 'e14', role: 'button', label: 'Archive', disabled: true },
		{ ref: 'e15', role: 'select', label: 'Status', options: ['Open', 'Signed'] },
		{ ref: 'e16', role: 'tab', label: 'Messages' },
	],
}

const click = (ref: string) => vetAgentAction({ kind: 'click', ref, explanation: 'x' }, page)

describe('Agent mode policy', () => {
	it('keeps the agent inside /app and out of Settings and sign-in', () => {
		expect(agentPathAllowed('/app/today')).toBe(true)
		expect(agentPathAllowed('/app/opportunities/deals?x=1')).toBe(true)
		expect(agentPathAllowed('/app/settings')).toBe(false)
		expect(agentPathAllowed('/auth/login')).toBe(false)
		expect(agentPathAllowed('/')).toBe(false)
		expect(agentPathAllowed('//evil.com/app')).toBe(false)
		expect(agentPathAllowed('https://evil.com/app')).toBe(false)
		expect(agentPathAllowed('/application')).toBe(false)
	})

	it('never presses send, sign, accept, agree or a form submit: those are handed to the athlete', () => {
		for (const ref of ['e1', 'e6', 'e11', 'e12', 'e5']) {
			const step = click(ref)
			expect(step.handOff, ref).toBe(true)
			expect(step.requiresApproval, ref).toBe(false)
		}
	})

	it('asks before saves, and acts on plain reads', () => {
		expect(click('e2').requiresApproval).toBe(true)
		expect(click('e2').handOff).toBeFalsy()
		expect(click('e3')).toMatchObject({ requiresApproval: false })
		expect(click('e3').handOff).toBeFalsy()
	})

	it('lets search forms run and internal links open, even with a risky-sounding name', () => {
		expect(click('e7').handOff).toBeFalsy()
		expect(click('e4').handOff).toBeFalsy()
		expect(click('e16').handOff).toBeFalsy()
		expect(click('e16').requiresApproval).toBe(false)
	})

	it('stops at account buttons, Settings links, disabled items and unknown refs', () => {
		for (const ref of ['e10', 'e13', 'e14', 'e99']) {
			expect(click(ref).action.kind, ref).toBe('ask_user')
		}
	})

	it('types only into ordinary text fields', () => {
		expect(vetAgentAction({ kind: 'type', ref: 'e8', text: 'Two posts', explanation: 'x' }, page).action.kind).toBe('type')
		expect(vetAgentAction({ kind: 'type', ref: 'e9', text: 'x', explanation: 'x' }, page).action.kind).toBe('ask_user')
		expect(vetAgentAction({ kind: 'type', ref: 'e2', text: 'x', explanation: 'x' }, page).action.kind).toBe('ask_user')
	})

	it('picks only from lists, and navigates only to allowed paths', () => {
		expect(vetAgentAction({ kind: 'select', ref: 'e15', text: 'Open', explanation: 'x' }, page).action.kind).toBe('select')
		expect(vetAgentAction({ kind: 'navigate', path: '/app/learn/nil-hub', explanation: 'x' }, page).action.kind).toBe('navigate')
		expect(vetAgentAction({ kind: 'navigate', path: '/app/settings', explanation: 'x' }, page).action.kind).toBe('ask_user')
	})

	it('treats payment, code and token fields as protected', () => {
		expect(fieldLooksSensitive({ label: 'Card number' })).toBe(true)
		expect(fieldLooksSensitive({ label: 'Pairing code' })).toBe(true)
		expect(fieldLooksSensitive({ autocomplete: 'one-time-code' })).toBe(true)
		expect(fieldLooksSensitive({ label: 'School name' })).toBe(false)
	})

	it('hands off mail and phone links', () => {
		expect(elementIsHandOff({ role: 'link', label: 'Coach', path: 'mailto:coach@example.com' })).not.toBeNull()
	})
})
