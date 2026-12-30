/**
 * Agent and adviser check: static educational content.
 * Not legal advice. Update RULES_CHECKED_ON whenever this file is reviewed.
 */

export const RULES_CHECKED_ON = '2026-12-30'

export type AgentAnswer = 'yes' | 'no' | 'unsure'

export type AgentCheckItem = {
	id: string
	/** The question the athlete answers */
	question: string
	/** Which answer is the red flag */
	flagWhen: 'yes' | 'no'
	/** Why it matters, in plain words */
	why: string
	/** Question to ask the agent or adviser before signing */
	ask: string
	/** Only shown in minors' mode */
	minorsOnly?: boolean
}

export const AGENT_REGISTRATION_NOTE =
	'Most states require athlete agents to register with the state, often through the secretary of state or a state athlete-agent registry. Search your state’s official government site for “athlete agent registration” and look the agent up by name before you sign.'

export const FEDERAL_FEE_CAP_NOTE = {
	status: 'pending' as const,
	text:
		'A federal NIL bill reported as passed by Congress on December 20, 2026 would cap agent fees at 5%. We have not confirmed that it was signed into law, so treat the cap as pending. You can still ask for a fee of 5% or less.',
}

export const AGENT_CHECK_ITEMS: readonly AgentCheckItem[] = [
	{
		id: 'registered',
		question: 'Is the agent registered as an athlete agent in your state?',
		flagWhen: 'no',
		why: 'Registration is required in most states and lets you check who you are dealing with.',
		ask: 'Which state are you registered in, and under what name can I look you up?',
	},
	{
		id: 'fee_over_5',
		question: 'Is the agent’s fee more than 5% of what you earn from deals?',
		flagWhen: 'yes',
		why: 'A pending federal bill would cap agent fees at 5%. Higher fees are worth questioning now.',
		ask: 'Will you take 5% or less, and is that written in the contract?',
	},
	{
		id: 'past_eligibility',
		question: 'Does the contract run past the end of your college eligibility?',
		flagWhen: 'yes',
		why: 'You can end up owing an agent from your pro or post-sport career for a college deal.',
		ask: 'Can the term end when my eligibility ends, or sooner?',
	},
	{
		id: 'fee_on_scholarship',
		question: 'Does the agent take a cut of scholarship or school revenue-share money?',
		flagWhen: 'yes',
		why: 'Scholarship and revenue-share money come from your school, not from deals the agent found.',
		ask: 'Can we write that you take no fee on scholarship or revenue-share payments?',
	},
	{
		id: 'third_party_paid',
		question: 'Is the agent paid by a third party, such as a collective, a brand or a booster?',
		flagWhen: 'yes',
		why: 'If someone else pays the agent, the agent may be working for them, not for you.',
		ask: 'Who pays you, and will you list every payment you get connected to my deals?',
	},
	{
		id: 'all_categories',
		question: 'Does the contract give the agent exclusive rights over every NIL category?',
		flagWhen: 'yes',
		why: 'Exclusivity over everything means you cannot take even a small local deal on your own.',
		ask: 'Can exclusivity cover only the categories you will actively work on?',
	},
	{
		id: 'auto_renew',
		question: 'Does the contract renew automatically?',
		flagWhen: 'yes',
		why: 'Auto-renewal can keep you locked in if you miss a notice date.',
		ask: 'Can renewal need both of us to agree in writing?',
	},
	{
		id: 'termination_clause',
		question: 'Is there a clear way for you to end the contract?',
		flagWhen: 'no',
		why: 'Without a termination clause you may have no clean way out if things go wrong.',
		ask: 'How can I end this, with how much notice, and what do I owe if I do?',
	},
	{
		id: 'upfront_fee',
		question: 'Does the agent ask for money up front?',
		flagWhen: 'yes',
		why: 'Real agents are usually paid a share of deals they bring in, not a fee to get started.',
		ask: 'Why is there an upfront fee, and is it refundable in writing?',
	},
	{
		id: 'pressure',
		question: 'Are you being pushed to sign fast?',
		flagWhen: 'yes',
		why: 'A good offer survives a few days for family and a lawyer to read it.',
		ask: 'Can I take a week to review this with my family and a lawyer?',
	},
	{
		id: 'guarantees',
		question: 'Has the agent promised guaranteed deals or a set amount of money?',
		flagWhen: 'yes',
		why: 'No one can guarantee NIL income. Big promises are a common sign of a bad actor.',
		ask: 'Which promises are written in the contract, and what happens if they don’t happen?',
	},
	{
		id: 'guardian_signs',
		question: 'Has a parent or guardian read the whole contract and agreed to sign with you?',
		flagWhen: 'no',
		why: 'Athletes under 18 need a parent or guardian to review and sign. Many contracts with minors can be undone without it.',
		ask: 'Can my parent or guardian join every meeting and sign the contract with me?',
		minorsOnly: true,
	},
]

export const AGENT_CHECK_DISCLAIMER =
	'Educational checklist only. It is not legal advice. Before you sign, have a lawyer who knows sports or NIL contracts read the agreement.'
