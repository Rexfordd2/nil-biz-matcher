/**
 * Reads the text of an NIL or endorsement agreement and points out the parts that most
 * often cost athletes money, rights or eligibility. It is a checklist for a careful read,
 * not legal advice: anything it raises is worth asking a lawyer or the school's NIL office about.
 */

export type FlagLevel = 'high' | 'medium' | 'info'

export type ContractFlag = {
	id: string
	level: FlagLevel
	title: string
	why: string
	ask: string
	/** The first sentence that matched, so the reader can find it. */
	excerpt?: string
}

type Rule = { id: string; level: FlagLevel; title: string; why: string; ask: string; re: RegExp }

const RULES: Rule[] = [
	{ id: 'perpetual', level: 'high', title: 'Rights that never end', re: /\b(perpetu\w*|in perpetuity|irrevocabl\w*|forever)\b/i, why: 'The brand could keep using your name, image or content long after the deal is over.', ask: 'Ask for use to end when the deal ends, or within a set number of months after.' },
	{ id: 'exclusive', level: 'high', title: 'Exclusivity', re: /\bexclusiv\w*|\bnon-?compet\w*|\bshall not (?:endorse|promote|work with)/i, why: 'You may be blocked from working with other brands, sometimes a whole category.', ask: 'Ask which category it covers, for how long, and whether it ends with the deal. Make sure it does not clash with your team or school sponsors.' },
	{ id: 'worldwide', level: 'medium', title: 'Worldwide, any media', re: /\b(worldwide|throughout the universe|all media|any media now known or hereafter)\b/i, why: 'Very broad use rights are worth more than one post.', ask: 'Ask to limit use to the channels and places in the deal, or to be paid more for broad use.' },
	{ id: 'morals', level: 'medium', title: 'Morals clause', re: /\bmoral\w* clause|\bconduct (?:that|which) (?:may )?(?:bring|reflect)|\bdisrepute\b|\bsole discretion\b/i, why: 'The brand may be able to end the deal or take back pay based on its own judgment.', ask: 'Ask for clear reasons, a chance to respond, and that you keep pay for work already done.' },
	{ id: 'auto_renew', level: 'medium', title: 'Automatic renewal', re: /\b(auto(?:matically)?[- ]renew\w*|renew\w* automatically|successive (?:terms|periods))\b/i, why: 'The deal could keep going unless someone cancels in time.', ask: 'Ask for renewal only in writing, or mark the cancel-by date on your calendar.' },
	{ id: 'one_sided_end', level: 'medium', title: 'Only the brand can end it', re: /\b(company|brand|sponsor) may terminate\b/i, why: 'If only one side can end the deal, you may be stuck while they are not.', ask: 'Ask for the same right to end it, with notice.' },
	{ id: 'pay_timing', level: 'medium', title: 'Slow or unclear pay', re: /\bnet\s?(45|60|90|120)\b|\bupon (?:the )?(?:company|brand)'?s? (?:satisfaction|approval)\b/i, why: 'Long waits or pay only when the brand is satisfied can mean late or no pay.', ask: 'Ask for pay within 30 days of delivery, with clear approval rules.' },
	{ id: 'clawback', level: 'high', title: 'Giving money back', re: /\b(claw ?back|repay|refund (?:all|any) (?:fees|compensation)|return (?:all|any) (?:fees|compensation))\b/i, why: 'You could owe money back, sometimes after you have spent it or paid tax on it.', ask: 'Ask to limit repayment to work you did not deliver.' },
	{ id: 'school_marks', level: 'high', title: 'School logos or uniforms', re: /\b(logo|logos|uniform|jersey|trademark|marks?)\b[^.]{0,60}\b(school|university|college|team|conference)\b|\b(school|university|college|team)\b[^.]{0,60}\b(logo|logos|uniform|jersey|trademark|marks?)\b/i, why: 'Using school marks usually needs the school\'s written permission.', ask: 'Ask your compliance office before agreeing, and get permission in writing.' },
	{ id: 'enrollment', level: 'high', title: 'Pay tied to your school choice', re: /\b(enroll\w*|attend\w*|commit\w*|transfer\w*|remain (?:at|on the roster))\b[^.]{0,80}\b(university|college|school|program|institution)\b/i, why: 'Pay tied to choosing or staying at a school can break NCAA, state and school rules.', ask: 'Talk to your school\'s NIL office before signing. Pay should be for real work, not a school choice.' },
	{ id: 'arbitration', level: 'info', title: 'Disputes go to arbitration', re: /\barbitrat\w*|\bwaive\w* (?:any )?right to (?:a )?jury\b/i, why: 'Disagreements would be settled privately, often in the brand\'s home state.', ask: 'Ask where it would happen and who pays for it.' },
	{ id: 'indemnify', level: 'medium', title: 'You cover their costs', re: /\bindemnif\w*|\bhold harmless\b/i, why: 'You might have to pay the brand\'s legal costs if something goes wrong.', ask: 'Ask for both sides to cover each other, and to limit it to your own mistakes.' },
	{ id: 'agent_fee', level: 'medium', title: 'Fee to an agent or agency', re: /\b(commission|agency fee|management fee)\b[^.]{0,40}\b(\d{2})\s?%/i, why: 'Some states cap what an agent can take from a student athlete.', ask: 'Check the fee against your state\'s rules with the State rules tool.' },
	{ id: 'confidential', level: 'info', title: 'You must keep it secret', re: /\bconfidential\w*|\bnon-?disclos\w*/i, why: 'You still have to report the deal to your school and to NIL Go where those rules apply.', ask: 'Ask for a line that allows reporting to your school, NIL Go, your parents and your advisors.' },
	{ id: 'assignment', level: 'info', title: 'The brand can hand the deal to someone else', re: /\bassign\w*[^.]{0,40}\bwithout (?:the )?(?:athlete|your|talent)'?s? (?:prior )?(?:written )?consent\b/i, why: 'Another company could take over the deal.', ask: 'Ask that you approve any hand-over.' },
]

function firstSentence(text: string, re: RegExp): string | undefined {
	const m = re.exec(text)
	if (!m) return undefined
	const start = Math.max(text.lastIndexOf('.', m.index) + 1, m.index - 160)
	const endDot = text.indexOf('.', m.index + m[0].length)
	const end = endDot === -1 ? Math.min(text.length, m.index + 220) : Math.min(endDot + 1, m.index + 260)
	return text.slice(start, end).replace(/\s+/g, ' ').trim()
}

export type ContractCheckInput = { text: string; minor?: boolean }

export function checkContract({ text, minor }: ContractCheckInput): ContractFlag[] {
	const t = (text || '').slice(0, 200_000)
	if (t.trim().length < 40) return []
	const flags: ContractFlag[] = []
	for (const r of RULES) {
		if (r.re.test(t)) flags.push({ id: r.id, level: r.level, title: r.title, why: r.why, ask: r.ask, excerpt: firstSentence(t, r.re) })
	}
	if (!/\$\s?\d|\b\d[\d,]*\s?(dollars|usd)\b/i.test(t)) {
		flags.push({ id: 'no_amount', level: 'high', title: 'No amount of pay found', why: 'If the pay is not written down, it is hard to collect.', ask: 'Ask for the amount, what it is for, and when it is paid, all in writing.' })
	}
	if (!/\b(term|terminat\w*|end date|expire\w*|through|until)\b/i.test(t)) {
		flags.push({ id: 'no_end', level: 'medium', title: 'No end date found', why: 'A deal without an end date can be hard to get out of.', ask: 'Ask for a start date, an end date and how either side can end it.' })
	}
	if (minor) {
		flags.push({ id: 'minor', level: 'high', title: 'Athlete is under 18', why: 'A parent or guardian usually has to sign, and some states need a court or school step for minors.', ask: 'Have a parent or guardian read and sign, and check your state rules first.' })
	}
	const order: Record<FlagLevel, number> = { high: 0, medium: 1, info: 2 }
	return flags.sort((a, b) => order[a.level] - order[b.level])
}

export const CONTRACT_CHECK_NOTE =
	'This is a reading checklist, not legal advice. It looks for common wording and can miss things or flag harmless lines. Have a lawyer, your school NIL office or a trusted advisor read any deal before you sign.'
