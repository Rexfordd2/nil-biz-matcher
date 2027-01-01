import { useEffect, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import AthletePortfolio from '../components/portfolio/AthletePortfolio'
import type { PortfolioModel } from '../portfolio/model'
import { isShareSlug, sanitizeSharedModel, withSignedMedia } from '../portfolio/shareModel'
import { CONTACT_ROLES, validateContactRequest, type ContactRole } from '../portfolio/contactRequest'

type State = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; model: PortfolioModel }

export function slugFromPath(pathname: string): string | null {
	const m = /^\/p\/([A-Za-z0-9]{10,24})\/?$/.exec(pathname)
	return m && isShareSlug(m[1]) ? m[1] : null
}

const field = 'w-full rounded-lg border border-[color:var(--pf-fg-20,#ccc)] bg-white px-3 py-2 text-sm text-[#111]'

function ContactForm({ slug, first, minor }: { slug: string; first: string; minor: boolean }) {
	const [open, setOpen] = useState(false)
	const [form, setForm] = useState({ senderName: '', senderRole: 'college_coach' as ContactRole, organization: '', senderEmail: '', message: '', website: '' })
	const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
	const [error, setError] = useState<string | null>(null)
	const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }))

	async function send(e: React.FormEvent) {
		e.preventDefault()
		setError(null)
		const check = validateContactRequest(form)
		if (!check.ok) return setError(check.error)
		setStatus('sending')
		try {
			const res = await fetch(`/api/portfolio/share?slug=${slug}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form) })
			const body = await res.json().catch(() => ({}))
			if (!res.ok || !body.ok) throw new Error(body.message || body.error || "Your message didn't go through. Please try again later.")
			setStatus('sent')
		} catch (err) {
			setStatus('idle')
			setError(err instanceof Error ? err.message : "Your message didn't go through.")
		}
	}

	if (status === 'sent') return <p className="rounded-2xl bg-[color:var(--pf-fg)] px-4 py-3 text-sm text-[color:var(--pf-bg)]" role="status">Sent. {minor ? `${first}'s parent or guardian` : first} will get your message and can reply by email.</p>
	if (!open)
		return (
			<button type="button" onClick={() => setOpen(true)} className="rounded-full bg-[var(--pf-brand)] px-5 py-2.5 text-sm font-semibold text-[var(--pf-ink)]" data-testid="contact-open">
				Contact {first}
			</button>
		)
	return (
		<form onSubmit={send} className="no-print max-w-lg space-y-3 rounded-2xl bg-[color:var(--pf-fg)] p-4 text-[color:var(--pf-bg)]" data-testid="contact-form">
			<p className="text-sm">{minor ? `${first} is under 18, so a parent or guardian reads these messages.` : `Your message goes to ${first}'s NIL Roster inbox. Your email isn't shown on this page.`}</p>
			<input className={field} placeholder="Your name" aria-label="Your name" value={form.senderName} onChange={set('senderName')} maxLength={120} />
			<select className={field} aria-label="Who you are" value={form.senderRole} onChange={set('senderRole')}>
				{CONTACT_ROLES.map(r => (
					<option key={r.id} value={r.id}>{r.label}</option>
				))}
			</select>
			<input className={field} placeholder="School, team or business" aria-label="School, team or business" value={form.organization} onChange={set('organization')} maxLength={160} />
			<input className={field} type="email" placeholder="Your email" aria-label="Your email" value={form.senderEmail} onChange={set('senderEmail')} maxLength={200} />
			<textarea className={field} rows={4} placeholder="Your message" aria-label="Your message" value={form.message} onChange={set('message')} maxLength={2000} />
			<div aria-hidden style={{ position: 'absolute', left: -10000 }}>
				<label>
					Website <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
				</label>
			</div>
			{error && <p className="text-sm font-medium text-[#ffb4a8]" role="alert">{error}</p>}
			<button type="submit" disabled={status === 'sending'} className="rounded-full bg-[var(--pf-brand)] px-5 py-2.5 text-sm font-semibold text-[var(--pf-ink)] disabled:opacity-60">
				{status === 'sending' ? 'Sending…' : 'Send message'}
			</button>
		</form>
	)
}

/** The page someone sees when an athlete sends them their share link. */
export default function SharedPortfolio() {
	const slug = slugFromPath(window.location.pathname)
	const [state, setState] = useState<State>({ kind: 'loading' })
	const ref = useRef<HTMLDivElement>(null)
	const print = useReactToPrint({ contentRef: ref, documentTitle: state.kind === 'ready' ? `${state.model.name} portfolio` : 'Athlete portfolio' })

	useEffect(() => {
		const meta = document.createElement('meta')
		meta.name = 'robots'
		meta.content = 'noindex, nofollow'
		document.head.appendChild(meta)
		return () => meta.remove()
	}, [])

	useEffect(() => {
		if (!slug) return setState({ kind: 'missing' })
		let live = true
		fetch(`/api/portfolio/share?slug=${slug}`)
			.then(async res => {
				if (res.status === 404 || res.status === 503) return live && setState({ kind: 'missing' })
				const body = await res.json()
				if (!res.ok || !body.ok) throw new Error('bad')
				const clean = sanitizeSharedModel(body.model)
				if (!clean) return live && setState({ kind: 'missing' })
				const model = withSignedMedia(clean, body.mediaUrls || {})
				document.title = `${model.name} · Athlete portfolio`
				if (live) setState({ kind: 'ready', model })
			})
			.catch(() => live && setState({ kind: 'error' }))
		return () => {
			live = false
		}
	}, [slug])

	if (state.kind !== 'ready')
		return (
			<div className="light-theme flex min-h-screen items-center justify-center bg-[#F6F1E6] p-6 text-center text-[#13203B]">
				<div className="max-w-sm space-y-3" data-testid={`shared-${state.kind}`}>
					<p className="font-serif text-2xl">{state.kind === 'loading' ? 'Opening portfolio…' : state.kind === 'missing' ? 'This link isn\'t active' : "This page couldn't load"}</p>
					{state.kind === 'missing' && <p className="text-sm opacity-75">The athlete may have turned it off. Ask them for a new link.</p>}
					{state.kind === 'error' && <p className="text-sm opacity-75">Check your connection and try again.</p>}
					<a href="/" className="inline-block text-sm underline">About NIL Roster</a>
				</div>
			</div>
		)

	const m = state.model
	const first = m.name.split(' ')[0] || m.name
	return (
		<div className="relative">
			<div className="no-print fixed right-3 top-3 z-[950] flex gap-2">
				<button type="button" onClick={() => print()} className="rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-[#13203B] shadow backdrop-blur">
					Save as PDF
				</button>
			</div>
			<div ref={ref}>
				<AthletePortfolio model={m} contact={<ContactForm slug={slug!} first={first} minor={m.minorsMode} />} />
			</div>
		</div>
	)
}
