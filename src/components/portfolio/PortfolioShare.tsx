import { useEffect, useMemo, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import type { PortfolioModel } from '../../portfolio/model'
import { shareUrl } from '../../portfolio/shareModel'
import { contactRoleLabel } from '../../portfolio/contactRequest'
import {
	deleteContactRequest,
	listContactRequests,
	loadMyShare,
	markContactRead,
	portfolioShareEnabled,
	publishShare,
	turnOffShare,
	type ContactRequest,
	type MyShare,
} from '../../portfolio/shareClient'
import { mediaKitRates } from '../../business/rateCardStore'
import MediaKitSheet from './MediaKitSheet'

type Props = {
	/** The page as strangers would see it (no device videos, minors' rules applied). */
	publicModel: PortfolioModel
	/** The portfolio on screen, for saving as a PDF. */
	portfolioRef: React.RefObject<HTMLDivElement>
	/** Everything the athlete put in the portfolio, for the data download. */
	rawPortfolio: unknown
	/** The made-up demo athlete: sharing shows how it works without saving anything. */
	demo?: boolean
}

export function shareMessage(name: string, link: string): string {
	return `Here is ${name}'s athlete portfolio, with film, numbers and how to reach them: ${link}`
}

function downloadJson(fileName: string, data: unknown) {
	const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
	const url = URL.createObjectURL(blob)
	const a = document.createElement('a')
	a.href = url
	a.download = fileName
	document.body.appendChild(a)
	a.click()
	a.remove()
	setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const btn = 'rounded-full border border-[#E3D8C3] bg-white px-4 py-2 text-sm font-medium text-[#13203B] hover:bg-[#F6EFE1] disabled:opacity-50'
const primary = 'rounded-full bg-[#13203B] px-4 py-2 text-sm font-semibold text-[#FBF7EE] hover:bg-[#1d2d50] disabled:opacity-50'

export default function PortfolioShare({ publicModel, portfolioRef, rawPortfolio, demo }: Props) {
	const enabled = !demo && portfolioShareEnabled()
	const [share, setShare] = useState<MyShare | null>(null)
	const [loaded, setLoaded] = useState(false)
	const [busy, setBusy] = useState<string | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [note, setNote] = useState<string | null>(null)
	const [guardian, setGuardian] = useState('')
	const [guardianOk, setGuardianOk] = useState(false)
	const [inbox, setInbox] = useState<ContactRequest[]>([])
	const kitRef = useRef<HTMLDivElement>(null)
	const rates = useMemo(() => mediaKitRates(), [])

	useEffect(() => {
		if (!enabled) return
		let live = true
		void Promise.all([loadMyShare(), listContactRequests()]).then(([s, reqs]) => {
			if (!live) return
			setShare(s)
			setInbox(reqs)
			if (s?.guardianApprovedBy) setGuardian(s.guardianApprovedBy)
			setLoaded(true)
		})
		return () => {
			live = false
		}
	}, [enabled])

	const liveLink = share && !share.revoked ? shareUrl(share.slug) : undefined
	const minor = publicModel.minorsMode
	const printPortfolio = useReactToPrint({ contentRef: portfolioRef, documentTitle: `${publicModel.name} portfolio` })
	const printKit = useReactToPrint({ contentRef: kitRef, documentTitle: `${publicModel.name} media kit` })

	async function publish() {
		setError(null)
		setNote(null)
		if (minor && (!guardianOk || guardian.trim().length < 2)) return setError('A parent or guardian needs to type their name and tick the box first.')
		setBusy(liveLink ? 'Updating your page…' : 'Making your link…')
		try {
			const slug = await publishShare(publicModel, { guardianApprovedBy: minor ? guardian : undefined, existingSlug: share?.slug })
			setShare(await loadMyShare() || { slug, viewCount: 0, updatedAt: new Date().toISOString(), revoked: false, minorsMode: minor })
			setNote(liveLink ? 'Your shared page now matches this preview.' : 'Your link is ready. Anyone with it can see this page.')
		} catch (e) {
			setError(e instanceof Error ? e.message : "The link couldn't be made.")
		} finally {
			setBusy(null)
		}
	}

	async function stop() {
		setError(null)
		setBusy('Turning off your link…')
		try {
			await turnOffShare()
			setShare(s => (s ? { ...s, revoked: true } : s))
			setNote('Your link is off. Anyone who opens it now sees a "not found" page.')
		} catch (e) {
			setError(e instanceof Error ? e.message : "The link couldn't be turned off.")
		} finally {
			setBusy(null)
		}
	}

	async function copy() {
		if (!liveLink) return
		try {
			await navigator.clipboard.writeText(liveLink)
			setNote('Link copied.')
		} catch {
			setNote(liveLink)
		}
	}

	async function nativeShare() {
		if (!liveLink) return
		const text = shareMessage(publicModel.name, liveLink)
		if (typeof navigator.share === 'function') {
			try {
				await navigator.share({ title: `${publicModel.name} portfolio`, text, url: liveLink })
			} catch {
				// The person closed the share sheet.
			}
		} else void copy()
	}

	const unread = inbox.filter(r => !r.readAt).length

	return (
		<section className="no-print space-y-4 rounded-3xl border border-[#E3D8C3] bg-[#FFFCF5] p-4 sm:p-5" aria-label="Share and export" data-testid="portfolio-share">
			<div>
				<h3 className="font-serif text-xl text-[#13203B]">Share and export</h3>
				<p className="text-sm text-[#13203B]/70">Send your page to coaches, recruiters and brands, or save it as a file.</p>
			</div>

			{error && <p className="rounded-xl bg-[#FBE9E7] px-3 py-2 text-sm text-[#8A1C12]" role="alert">{error}</p>}
			{note && <p className="rounded-xl bg-[#EAF3EA] px-3 py-2 text-sm text-[#1F4D2A] break-all" role="status">{note}</p>}

			<div className="rounded-2xl bg-white p-4">
				<div className="text-sm font-semibold text-[#13203B]">Share link</div>
				{!enabled && (
					<p className="mt-1 text-sm text-[#13203B]/70" data-testid="share-off-note">
						{demo ? 'On a real profile, this makes a private link to your page that you can text, email or post, and turn off any time.' : 'Share links are almost ready. Until then, save your page as a PDF below.'}
					</p>
				)}
				{enabled && loaded && (
					<div className="mt-2 space-y-3">
						{liveLink ? (
							<>
								<p className="break-all rounded-xl bg-[#F6EFE1] px-3 py-2 font-mono text-sm text-[#13203B]">{liveLink}</p>
								<p className="text-xs text-[#13203B]/60">
									{share!.viewCount} {share!.viewCount === 1 ? 'view' : 'views'} · updated {new Date(share!.updatedAt).toLocaleDateString()}
									{share!.guardianApprovedBy ? ` · approved by ${share!.guardianApprovedBy}` : ''}
								</p>
								<div className="flex flex-wrap gap-2">
									<button type="button" className={primary} onClick={nativeShare} disabled={Boolean(busy)}>Share</button>
									<button type="button" className={btn} onClick={copy} disabled={Boolean(busy)}>Copy link</button>
									<a className={btn} href={`sms:?&body=${encodeURIComponent(shareMessage(publicModel.name, liveLink))}`}>Text it</a>
									<a className={btn} href={`mailto:?subject=${encodeURIComponent(`${publicModel.name} athlete portfolio`)}&body=${encodeURIComponent(shareMessage(publicModel.name, liveLink))}`}>Email it</a>
									<button type="button" className={btn} onClick={publish} disabled={Boolean(busy)}>Update shared page</button>
									<button type="button" className={btn} onClick={stop} disabled={Boolean(busy)}>Turn off link</button>
								</div>
								<p className="text-xs text-[#13203B]/60">The shared page is a copy. After you change your portfolio, tap Update shared page.</p>
							</>
						) : (
							<>
								<p className="text-sm text-[#13203B]/75">
									Makes a private link to the page below. It isn't listed in search engines, and you can turn it off any time. {minor ? 'Your city, social links and device videos stay off it.' : 'Videos saved only on this device stay off it.'}
								</p>
								{minor && (
									<div className="space-y-2 rounded-xl border border-[#E3D8C3] p-3" data-testid="guardian-approval">
										<p className="text-sm font-medium text-[#13203B]">For a parent or guardian</p>
										<p className="text-xs text-[#13203B]/70">This athlete is under 18. Messages from the page come to this account's inbox, so please check it.</p>
										<input value={guardian} onChange={e => setGuardian(e.target.value.slice(0, 120))} placeholder="Parent or guardian full name" aria-label="Parent or guardian full name" className="w-full rounded-lg border border-[#E3D8C3] px-3 py-2 text-sm" />
										<label className="flex items-start gap-2 text-sm text-[#13203B]">
											<input type="checkbox" checked={guardianOk} onChange={e => setGuardianOk(e.target.checked)} className="mt-1" />
											<span>I'm this athlete's parent or guardian, I've looked at this page, and I'm OK with sharing it.</span>
										</label>
									</div>
								)}
								<button type="button" className={primary} onClick={publish} disabled={Boolean(busy)}>
									{share?.revoked ? 'Turn link back on' : 'Make my share link'}
								</button>
							</>
						)}
						{busy && <p className="text-xs text-[#13203B]/60">{busy}</p>}
					</div>
				)}
			</div>

			<div className="rounded-2xl bg-white p-4">
				<div className="text-sm font-semibold text-[#13203B]">Save as a file</div>
				<div className="mt-2 flex flex-wrap gap-2">
					<button type="button" className={btn} onClick={() => printPortfolio()}>Portfolio PDF</button>
					<button type="button" className={btn} onClick={() => printKit()}>Media kit PDF</button>
					<button
						type="button"
						className={btn}
						onClick={() => downloadJson(`${publicModel.name.replace(/[^\w-]+/g, '-').toLowerCase()}-portfolio.json`, { exportedAt: new Date().toISOString(), portfolio: rawPortfolio, publicPage: publicModel })}
					>
						Download my data
					</button>
				</div>
				<p className="mt-2 text-xs text-[#13203B]/60">PDFs open your print window. Choose Save as PDF. The media kit is one page for brands{rates.length ? ', with the rates you picked' : ''}.</p>
			</div>

			{enabled && loaded && (
				<div className="rounded-2xl bg-white p-4" data-testid="portfolio-inbox">
					<div className="text-sm font-semibold text-[#13203B]">
						Messages from your page {unread > 0 && <span className="ml-1 rounded-full bg-[#B08D57] px-2 py-0.5 text-xs text-white">{unread} new</span>}
					</div>
					{minor && <p className="mt-1 text-xs text-[#13203B]/70">For the parent or guardian to read and answer.</p>}
					{inbox.length === 0 ? (
						<p className="mt-1 text-sm text-[#13203B]/60">No messages yet. Coaches, recruiters and brands can write to you from your shared page.</p>
					) : (
						<ul className="mt-2 divide-y divide-[#F0E8D8]">
							{inbox.map(r => (
								<li key={r.id} className="py-3 text-sm">
									<div className="flex flex-wrap items-baseline justify-between gap-2">
										<span className={r.readAt ? 'text-[#13203B]' : 'font-semibold text-[#13203B]'}>
											{r.senderName} · {contactRoleLabel(r.senderRole)}
											{r.organization ? ` · ${r.organization}` : ''}
										</span>
										<span className="text-xs text-[#13203B]/50">{new Date(r.createdAt).toLocaleDateString()}</span>
									</div>
									<p className="mt-1 whitespace-pre-wrap text-[#13203B]/85">{r.message}</p>
									<div className="mt-2 flex flex-wrap gap-2">
										<a className={btn} href={`mailto:${r.senderEmail}?subject=${encodeURIComponent(`Re: ${publicModel.name}`)}`}>Reply by email</a>
										{!r.readAt && (
											<button type="button" className={btn} onClick={() => { void markContactRead(r.id); setInbox(x => x.map(y => (y.id === r.id ? { ...y, readAt: new Date().toISOString() } : y))) }}>
												Mark read
											</button>
										)}
										<button type="button" className={btn} onClick={() => { void deleteContactRequest(r.id); setInbox(x => x.filter(y => y.id !== r.id)) }}>
											Delete
										</button>
									</div>
									<p className="mt-1 text-xs text-[#13203B]/50">Check who they are before you share anything private. Real coaches can be reached through their school's athletics site.</p>
								</li>
							))}
						</ul>
					)}
				</div>
			)}

			<div aria-hidden style={{ position: 'absolute', left: -10000, top: 0, width: 800 }}>
				<div ref={kitRef}>
					<MediaKitSheet model={publicModel} link={liveLink} rates={rates} />
				</div>
			</div>
		</section>
	)
}
