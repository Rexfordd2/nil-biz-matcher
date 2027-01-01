/**
 * Messages sent from a shared portfolio page, checked the same way in the browser and on the server.
 * This file has no imports so the server route can load it directly.
 */

export function isShareSlug(s: unknown): s is string {
	return typeof s === 'string' && /^[A-Za-z0-9]{10,24}$/.test(s)
}

function str(v: unknown, max: number): string | undefined {
	if (typeof v !== 'string') return undefined
	const t = v.replace(/\s+/g, ' ').trim()
	return t ? t.slice(0, max) : undefined
}

export const CONTACT_ROLES = [
	{ id: 'college_coach', label: 'College coach' },
	{ id: 'recruiter', label: 'Recruiter or scout' },
	{ id: 'brand', label: 'Brand' },
	{ id: 'local_business', label: 'Local business' },
	{ id: 'agency', label: 'Agency or collective' },
	{ id: 'nonprofit', label: 'Nonprofit or booster club' },
	{ id: 'media', label: 'Media' },
	{ id: 'other', label: 'Something else' },
] as const

export type ContactRole = (typeof CONTACT_ROLES)[number]['id']

export type ContactRequestInput = {
	senderName: string
	senderRole: ContactRole
	organization?: string
	senderEmail: string
	message: string
}

/** Checks a message sent from a shared page. Returns the cleaned request, or the reason it can't go. */
export function validateContactRequest(raw: unknown): { ok: true; value: ContactRequestInput } | { ok: false; error: string } {
	const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
	const senderName = str(r.senderName, 120)
	const organization = str(r.organization, 160)
	const senderEmail = str(r.senderEmail, 200)
	const message = typeof r.message === 'string' ? r.message.trim().slice(0, 2000) : ''
	const role = CONTACT_ROLES.find(x => x.id === r.senderRole)?.id
	if (!senderName || senderName.length < 2) return { ok: false, error: 'Add your name.' }
	if (!role) return { ok: false, error: 'Pick who you are.' }
	if (!senderEmail || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(senderEmail)) return { ok: false, error: 'Add an email address the athlete can reply to.' }
	if (message.length < 10) return { ok: false, error: 'Write a short message, at least 10 characters.' }
	if (/https?:\/\/\S+.*https?:\/\/\S+.*https?:\/\//is.test(message)) return { ok: false, error: 'Please keep links to two or fewer.' }
	return { ok: true, value: { senderName, senderRole: role, organization, senderEmail, message } }
}

export function contactRoleLabel(id: string): string {
	return CONTACT_ROLES.find(x => x.id === id)?.label || 'Something else'
}
