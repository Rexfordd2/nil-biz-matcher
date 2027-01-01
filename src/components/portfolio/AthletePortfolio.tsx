import './portfolio.css'
import { useEffect, useRef, useState } from 'react'
import type { PortfolioMediaPost, PortfolioModel, PortfolioStat } from '../../portfolio/model'
import { loadDeviceVideo } from '../../portfolio/media'

function prefersReducedMotion(): boolean {
	return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Adds "is-in" to every .pf-reveal inside the page as it scrolls into view. */
function useReveal(root: React.RefObject<HTMLElement>) {
	useEffect(() => {
		const el = root.current
		if (!el) return
		const items = Array.from(el.querySelectorAll<HTMLElement>('.pf-reveal'))
		if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
			items.forEach(i => i.classList.add('is-in'))
			return
		}
		const io = new IntersectionObserver(
			entries => {
				for (const e of entries) {
					if (e.isIntersecting) {
						e.target.classList.add('is-in')
						io.unobserve(e.target)
					}
				}
			},
			{ rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
		)
		items.forEach(i => io.observe(i))
		return () => io.disconnect()
	}, [root])
}

function CountUp({ stat }: { stat: PortfolioStat }) {
	const ref = useRef<HTMLSpanElement>(null)
	const [text, setText] = useState(stat.count === undefined ? stat.value : `${stat.prefix ?? ''}0${stat.suffix ?? ''}`)
	useEffect(() => {
		if (stat.count === undefined) return
		const el = ref.current
		const decimals = (String(stat.count).split('.')[1] || '').length
		const fmt = (n: number) => `${stat.prefix ?? ''}${decimals ? n.toFixed(decimals) : Math.round(n).toLocaleString('en-US')}${stat.suffix ?? ''}`
		if (!el || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
			setText(fmt(stat.count))
			return
		}
		let raf = 0
		const io = new IntersectionObserver(entries => {
			if (!entries.some(e => e.isIntersecting)) return
			io.disconnect()
			let start = -1
			const dur = 1100
			const tick = (t: number) => {
				// The frame time can be earlier than now(), so start from the first frame.
				if (start < 0) start = t
				const k = Math.max(0, Math.min(1, (t - start) / dur))
				const eased = 1 - Math.pow(1 - k, 3)
				setText(fmt(stat.count! * eased))
				if (k < 1) raf = requestAnimationFrame(tick)
			}
			raf = requestAnimationFrame(tick)
		})
		io.observe(el)
		return () => {
			io.disconnect()
			cancelAnimationFrame(raf)
		}
	}, [stat])
	return (
		<span ref={ref} className="tabular-nums">
			{text}
		</span>
	)
}

function Chapter({ n, id, title, children }: { n: number; id: string; title: string; children: React.ReactNode }) {
	return (
		<section id={id} className="pf-chapter scroll-mt-20 border-t border-[color:var(--pf-fg-10)] py-14 sm:py-20">
			<div className="pf-reveal mb-8 flex items-baseline gap-4">
				<span className="pf-display text-sm text-[var(--pf-accent)]">{String(n).padStart(2, '0')}</span>
				<h2 className="pf-display text-[clamp(1.8rem,5vw,3.2rem)] font-semibold leading-none tracking-tight text-[color:var(--pf-fg)]">{title}</h2>
			</div>
			{children}
		</section>
	)
}

/** The hero backdrop for each design. */
function HeroArt({ m }: { m: PortfolioModel }) {
	if (m.heroImage) return <img src={m.heroImage} alt="" className="pf-kenburns absolute inset-0 h-full w-full object-cover" />
	if (m.design === 'voltage')
		return (
			<div aria-hidden className="absolute inset-0 overflow-hidden">
				<div className="pf-aurora pf-aurora-a" />
				<div className="pf-aurora pf-aurora-b" />
				<div className="pf-grid absolute inset-0" />
			</div>
		)
	if (m.design === 'mixtape')
		return (
			<div aria-hidden className="pf-poster absolute inset-0 overflow-hidden">
				{Array.from({ length: 7 }).map((_, i) => (
					<div key={i} className="pf-poster-row whitespace-nowrap" style={{ animationDelay: `${i * -3}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}>
						{Array.from({ length: 6 }).map((__, k) => (
							<span key={k}>{m.name} </span>
						))}
					</div>
				))}
				<div className="pf-grain absolute inset-0" />
			</div>
		)
	if (m.design === 'letterman')
		return (
			<div aria-hidden className="absolute inset-0 overflow-hidden">
				<div className="pf-stripes absolute inset-x-0 top-0 h-5" />
				<div className="pf-patch absolute right-5 top-14 flex h-40 w-40 items-center justify-center rounded-full sm:right-12 sm:h-56 sm:w-56">
					<span className="pf-display text-[5rem] font-bold leading-none sm:text-[7rem]">{m.initials[0]}</span>
				</div>
			</div>
		)
	if (m.design === 'frontpage')
		return (
			<div aria-hidden className="absolute inset-x-5 top-6 sm:inset-x-10">
				<div className="pf-masthead flex items-center justify-between py-2 text-[10px] uppercase tracking-[.3em]">
					<span>{m.sportsLine.split('·')[0] || 'Athlete'}</span>
					<span>Vol. 1</span>
					<span>{new Date().getFullYear()}</span>
				</div>
			</div>
		)
	return (
		<svg aria-hidden className="pf-lanes absolute inset-0 h-full w-full" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
			{Array.from({ length: 9 }).map((_, i) => (
				<path key={i} d={`M -50 ${120 + i * 55} C 250 ${60 + i * 52}, 520 ${200 + i * 48}, 860 ${110 + i * 56}`} fill="none" stroke="currentColor" strokeWidth={i === 4 ? 2.5 : 1} style={{ animationDelay: `${i * 120}ms` }} />
			))}
		</svg>
	)
}

/** Plays a video the athlete kept on this device. */
function DeviceVideo({ src, className, controls }: { src: string; className?: string; controls?: boolean }) {
	const [url, setUrl] = useState<string | null>(null)
	const [missing, setMissing] = useState(false)
	useEffect(() => {
		let live = true
		let made: string | null = null
		loadDeviceVideo(src).then(b => {
			if (!live) return
			if (!b) return setMissing(true)
			made = URL.createObjectURL(b)
			setUrl(made)
		})
		return () => {
			live = false
			if (made) URL.revokeObjectURL(made)
		}
	}, [src])
	if (missing) return <div className={`flex items-center justify-center p-6 text-center text-xs text-[color:var(--pf-fg-55)] ${className || ''}`}>This video is saved on another device.</div>
	if (!url) return <div className={`pf-shimmer ${className || ''}`} />
	return <video src={url} className={className} controls={controls} muted={!controls} playsInline loop={!controls} autoPlay={!controls} preload="metadata" />
}

function PostTile({ post: p, index, onOpen }: { post: PortfolioMediaPost; index: number; onOpen: () => void }) {
	const label = p.kind === 'video' ? `Play video${p.caption ? `: ${p.caption}` : ''}` : `Open photo${p.caption ? `: ${p.caption}` : ''}`
	return (
		<figure className="pf-reveal pf-post mb-3 break-inside-avoid overflow-hidden rounded-2xl" style={{ transitionDelay: `${Math.min(index, 8) * 60}ms` }}>
			<button type="button" onClick={onOpen} aria-label={label} className="group relative block w-full text-left">
				{p.kind === 'photo' && p.image && <img src={p.image} alt={p.caption || ''} loading="lazy" className="w-full object-cover transition duration-700 group-hover:scale-[1.04]" />}
				{p.kind === 'video' && p.deviceSrc && <DeviceVideo src={p.deviceSrc} className="aspect-[4/5] w-full object-cover" />}
				{p.kind === 'video' && p.fileUrl && <video src={p.fileUrl} className="aspect-[4/5] w-full object-cover" muted playsInline loop autoPlay preload="metadata" />}
				{p.kind === 'video' && p.video && (
					<div className="pf-video-card flex aspect-[4/5] w-full flex-col justify-between p-4">
						<span className="text-[11px] font-semibold uppercase tracking-[.2em] text-[var(--pf-accent)]">{p.video.platform}</span>
						<span className="pf-display text-xl font-semibold leading-tight text-[color:var(--pf-fg)]">{p.caption || 'Watch'}</span>
					</div>
				)}
				{p.kind === 'video' && (
					<span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--pf-brand)] text-sm text-[var(--pf-ink)] shadow-lg transition group-hover:scale-110">▶</span>
				)}
			</button>
			{p.caption && p.kind === 'photo' && <figcaption className="px-1 pt-2 text-[13px] leading-snug text-[color:var(--pf-fg-80)]">{p.caption}</figcaption>}
		</figure>
	)
}

function PostViewer({ posts, index, onClose, onStep }: { posts: PortfolioMediaPost[]; index: number; onClose: () => void; onStep: (d: 1 | -1) => void }) {
	const p = posts[index]
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose()
			if (e.key === 'ArrowRight') onStep(1)
			if (e.key === 'ArrowLeft') onStep(-1)
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [onClose, onStep])
	return (
		<div role="dialog" aria-modal="true" aria-label="Post" className="pf-viewer fixed inset-0 z-[1200] flex flex-col bg-[#050507]/[.97] p-3 backdrop-blur-md text-white sm:p-8" onClick={onClose}>
			<div className="flex items-center justify-between text-sm">
				<span className="opacity-70">
					{index + 1} of {posts.length}
				</span>
				<button type="button" onClick={onClose} className="rounded-full bg-white/10 px-4 py-2 font-medium">
					Close
				</button>
			</div>
			<div className="flex min-h-0 flex-1 items-center justify-center py-3" onClick={e => e.stopPropagation()}>
				{p.kind === 'photo' && p.image && <img src={p.image} alt={p.caption || ''} className="max-h-full max-w-full rounded-xl object-contain" />}
				{p.kind === 'video' && p.deviceSrc && <DeviceVideo src={p.deviceSrc} controls className="max-h-full max-w-full rounded-xl" />}
				{p.kind === 'video' && p.fileUrl && <video src={p.fileUrl} controls playsInline preload="metadata" className="max-h-full max-w-full rounded-xl" />}
				{p.kind === 'video' && p.video?.embedUrl && (
					<iframe src={p.video.embedUrl} title={p.caption || 'Video'} className="aspect-video w-full max-w-4xl rounded-xl" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
				)}
				{p.kind === 'video' && p.video && !p.video.embedUrl && (
					<a href={p.video.url} target="_blank" rel="noopener noreferrer" className="rounded-2xl bg-white px-6 py-4 text-base font-semibold text-black">
						Watch on {p.video.platform} ↗
					</a>
				)}
			</div>
			<div className="flex items-center justify-between gap-3" onClick={e => e.stopPropagation()}>
				<button type="button" onClick={() => onStep(-1)} aria-label="Previous post" className="h-11 w-11 shrink-0 rounded-full bg-white/10 text-lg">
					‹
				</button>
				<p className="min-w-0 flex-1 text-center text-sm opacity-85">{p.caption}</p>
				<button type="button" onClick={() => onStep(1)} aria-label="Next post" className="h-11 w-11 shrink-0 rounded-full bg-white/10 text-lg">
					›
				</button>
			</div>
		</div>
	)
}

type Props = {
	model: PortfolioModel
	/** Shown above the page, for example "Example athlete". */
	note?: string
	/** A contact form or button, shown in the closing chapter (the shared page uses this). */
	contact?: React.ReactNode
}

export default function AthletePortfolio({ model: m, note, contact }: Props) {
	const root = useRef<HTMLDivElement>(null)
	useReveal(root)

	const chapters = [
		(m.focus || m.milestones.length || m.personality) && { id: 'story', title: 'Story' },
		m.posts.length > 0 && { id: 'posts', title: 'Posts' },
		m.stats.length > 0 && { id: 'numbers', title: 'By the numbers' },
		m.film.length > 0 && { id: 'film', title: 'Film' },
		(m.references || []).length > 0 && { id: 'references', title: 'In their words' },
		(m.interests.length || m.traits.length || m.samplePosts.length || m.logos.length) && { id: 'brand', title: 'Brand' },
		{ id: 'work', title: 'Work with me' },
	].filter(Boolean) as Array<{ id: string; title: string }>

	const [first, ...rest] = m.name.split(' ')
	const marquee = [...m.interests, ...m.traits]
	const t = m.tokens
	const [viewing, setViewing] = useState<number | null>(null)

	return (
		<div
			ref={root}
			className="pf-root relative overflow-hidden rounded-3xl bg-[color:var(--pf-bg)] text-[color:var(--pf-fg)]"
			data-design={m.design}
			style={{
				['--pf-bg' as string]: t.bg,
				['--pf-fg' as string]: t.fg,
				['--pf-font' as string]: t.font,
				['--pf-accent' as string]: t.accentText,
				['--pf-brand' as string]: t.primary,
				['--pf-ink' as string]: t.accentInk,
				['--pf-soft' as string]: t.accentSoft,
				['--pf-second' as string]: t.secondaryText,
				['--pf-brand2' as string]: t.secondary,
			}}
			data-testid="athlete-portfolio"
		>
			{note && <div className="bg-[var(--pf-brand)] px-4 py-2 text-center text-xs font-semibold tracking-wide text-[var(--pf-ink)]">{note}</div>}

			<header className="pf-hero relative flex min-h-[86vh] flex-col justify-end overflow-hidden px-5 pb-10 pt-24 sm:px-10 sm:pb-14">
				<HeroArt m={m} />
				<div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_80%_at_80%_10%,var(--pf-soft),transparent_60%),linear-gradient(to_top,var(--pf-bg)_8%,var(--pf-bg-55)_45%,var(--pf-bg-15))]" />
				<div aria-hidden className="pf-signature pointer-events-none absolute -right-6 top-6 select-none pf-display text-[clamp(10rem,38vw,26rem)] font-bold leading-none">
					{m.initials}
				</div>

				<div className="relative">
					<p className="pf-in text-[11px] font-semibold uppercase tracking-[.28em] text-[var(--pf-accent)]" style={{ animationDelay: '80ms' }}>
						{m.sportsLine || 'Athlete'}
					</p>
					<h1 className="mt-3 pf-display font-semibold leading-[.9] tracking-tight text-[color:var(--pf-fg)]">
						<span className="pf-in block text-[clamp(3rem,12vw,8rem)]" style={{ animationDelay: '160ms' }}>{first}</span>
						{rest.length > 0 && (
							<span className="pf-in block text-[clamp(3rem,12vw,8rem)] text-[var(--pf-accent)]" style={{ animationDelay: '260ms' }}>
								{rest.join(' ')}
							</span>
						)}
					</h1>
					<div className="pf-in mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[color:var(--pf-fg-80)]" style={{ animationDelay: '380ms' }}>
						{m.schoolLine && <span>{m.schoolLine}</span>}
						{m.location && <span>{m.location}</span>}
					</div>
				</div>
				<div className="pf-scrollcue relative mt-10 flex items-center gap-3 text-xs uppercase tracking-[.2em] text-[color:var(--pf-fg-55)]">
					<span className="h-px w-10 bg-[color:var(--pf-fg-40)]" /> Scroll
				</div>
			</header>

			<nav aria-label="Chapters" className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-y border-[color:var(--pf-fg-10)] bg-[color:var(--pf-bg-85)] px-4 backdrop-blur sm:px-8">
				{chapters.map((c, i) => (
					<a key={c.id} href={`#${c.id}`} className="whitespace-nowrap px-3 py-3 text-xs font-medium text-[color:var(--pf-fg-70)] transition hover:text-[color:var(--pf-fg)]">
						<span className="mr-1.5 text-[var(--pf-accent)]">{String(i + 1).padStart(2, '0')}</span>
						{c.title}
					</a>
				))}
			</nav>

			<div className="px-5 sm:px-10">
				{chapters.map((c, i) => {
					const n = i + 1
					if (c.id === 'story')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								<div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
									<div className="space-y-6">
										{m.focus && <p className="pf-reveal pf-display text-[clamp(1.35rem,3.2vw,2.1rem)] leading-snug text-[color:var(--pf-fg)]">Right now: {m.focus}</p>}
										{m.personality && <p className="pf-reveal max-w-xl text-base leading-relaxed text-[color:var(--pf-fg-75)]">{m.personality}</p>}
										{m.goals.length > 0 && (
											<div className="pf-reveal">
												<p className="text-[11px] uppercase tracking-[.2em] text-[color:var(--pf-fg-50)]">Where I'm headed</p>
												<p className="mt-2 text-lg text-[color:var(--pf-fg)]">{m.goals.join('  ·  ')}</p>
											</div>
										)}
									</div>
									{m.milestones.length > 0 && (
										<ol className="space-y-0">
											{m.milestones.map((ms, k) => (
												<li key={k} className="pf-reveal flex gap-4 border-l border-[var(--pf-accent)]/50 pb-6 pl-5" style={{ transitionDelay: `${k * 90}ms` }}>
													<span className="-ml-[27px] mt-1.5 h-3 w-3 shrink-0 rounded-full bg-[var(--pf-brand)] shadow-[0_0_0_4px_var(--pf-bg)]" />
													<span className="text-[15px] leading-relaxed text-[color:var(--pf-fg-90)]">{ms}</span>
												</li>
											))}
										</ol>
									)}
								</div>
							</Chapter>
						)
					if (c.id === 'posts')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								<div className="pf-posts columns-2 gap-3 sm:columns-3 [column-fill:_balance]">
									{m.posts.map((p, k) => (
										<PostTile key={p.id} post={p} index={k} onOpen={() => setViewing(k)} />
									))}
								</div>
							</Chapter>
						)
					if (c.id === 'numbers')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								<div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-[color:var(--pf-fg-10)] sm:grid-cols-3 lg:grid-cols-4">
									{m.stats.map((s, k) => (
										<div key={k} className="pf-reveal bg-[color:var(--pf-bg)] p-5 sm:p-7" style={{ transitionDelay: `${k * 70}ms` }}>
											<div className="pf-display text-[clamp(2rem,6vw,3.4rem)] font-semibold leading-none text-[color:var(--pf-fg)]">
												<CountUp stat={s} />
											</div>
											<div className="mt-2 text-xs uppercase tracking-[.16em] text-[color:var(--pf-fg-55)]">{s.label}</div>
											{s.verifiedBy && <div className="pf-verified mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold">✓ {s.verifiedBy}</div>}
										</div>
									))}
								</div>
								{m.proof.length > 0 && (
									<ul className="mt-6 grid gap-2 sm:grid-cols-2">
										{m.proof.map((pr, k) => (
											<li key={k} className="pf-reveal flex items-center justify-between gap-3 rounded-xl border border-[color:var(--pf-fg-10)] px-4 py-3">
												<span className="text-sm text-[color:var(--pf-fg-85)]">
													{pr.label}: <strong className="text-[color:var(--pf-fg)]">{pr.value}</strong>
												</span>
												<span className="shrink-0 text-[11px] text-[color:var(--pf-fg-55)]">{pr.source}</span>
											</li>
										))}
									</ul>
								)}
							</Chapter>
						)
					if (c.id === 'film')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								<div className="grid gap-3 sm:grid-cols-2">
									{m.film.map((f, k) => (
										<a key={k} href={f.url} target="_blank" rel="noopener noreferrer" className="pf-reveal group flex items-center justify-between rounded-2xl border border-[color:var(--pf-fg-15)] p-5 transition hover:border-[var(--pf-accent)] hover:bg-[var(--pf-soft)]">
											<span>
												<span className="block text-[11px] uppercase tracking-[.18em] text-[color:var(--pf-fg-50)]">{f.platform}</span>
												<span className="mt-1 block text-lg font-semibold text-[color:var(--pf-fg)]">{f.label}</span>
											</span>
											<span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--pf-brand)] text-[var(--pf-ink)] transition group-hover:scale-110">▶</span>
										</a>
									))}
								</div>
							</Chapter>
						)
					if (c.id === 'brand')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								{marquee.length > 0 && (
									<div className="pf-marquee -mx-5 mb-10 overflow-hidden border-y border-[color:var(--pf-fg-10)] py-5 sm:-mx-10" aria-label="Interests and values">
										<div className="pf-marquee-track flex w-max gap-10 whitespace-nowrap pf-display text-[clamp(1.5rem,4vw,2.6rem)] text-[color:var(--pf-fg-85)]">
											{[...marquee, ...marquee].map((t, k) => (
												<span key={k} aria-hidden={k >= marquee.length} className="flex items-center gap-10">
													{t}
													<span className="text-[var(--pf-accent)]">✦</span>
												</span>
											))}
										</div>
									</div>
								)}
								<div className="grid gap-8 lg:grid-cols-2">
									{m.interests.length > 0 && (
										<div className="pf-reveal">
											<p className="text-[11px] uppercase tracking-[.2em] text-[color:var(--pf-fg-50)]">Partnerships I'm open to</p>
											<div className="mt-3 flex flex-wrap gap-2">
												{m.interests.map(t => (
													<span key={t} className="rounded-full border border-[var(--pf-accent)]/60 bg-[var(--pf-soft)] px-3.5 py-1.5 text-sm text-[color:var(--pf-fg)]">{t}</span>
												))}
											</div>
										</div>
									)}
									{m.samplePosts.length > 0 && (
										<div className="pf-reveal">
											<p className="text-[11px] uppercase tracking-[.2em] text-[color:var(--pf-fg-50)]">Content I make</p>
											<ul className="mt-3 space-y-2">
												{m.samplePosts.map(s => (
													<li key={s} className="rounded-xl bg-[color:var(--pf-fg-5)] px-4 py-3 text-sm text-[color:var(--pf-fg-85)]">{s}</li>
												))}
											</ul>
										</div>
									)}
								</div>
								{m.gallery.length > 0 && (
									<div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
										{m.gallery.map((src, k) => (
											<div key={k} className="pf-reveal aspect-[4/5] overflow-hidden rounded-2xl" style={{ transitionDelay: `${k * 80}ms` }}>
												<img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 hover:scale-105" />
											</div>
										))}
									</div>
								)}
								{m.logos.length > 0 && (
									<div className="pf-reveal mt-10 flex flex-wrap items-center gap-6 opacity-80">
										{m.logos.map((src, k) => (
											<img key={k} src={src} alt="" loading="lazy" className="h-10 w-auto object-contain" />
										))}
									</div>
								)}
							</Chapter>
						)
					if (c.id === 'references')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								<div className="grid gap-5 md:grid-cols-2">
									{m.references.map((r, k) => (
										<figure key={k} className="pf-reveal rounded-2xl border border-[color:var(--pf-fg-10)] p-5" style={{ transitionDelay: `${k * 80}ms` }}>
											<blockquote className="pf-display text-lg leading-snug text-[color:var(--pf-fg)]">“{r.quote}”</blockquote>
											<figcaption className="mt-4 text-sm text-[color:var(--pf-fg-80)]">
												{[r.name, r.role, r.organization].filter(Boolean).join(' · ')}
											</figcaption>
										</figure>
									))}
								</div>
								<p className="mt-4 text-xs text-[color:var(--pf-fg-50)]">Shared by the athlete.</p>
							</Chapter>
						)
					return (
						<Chapter key={c.id} n={n} id={c.id} title={c.title}>
							<div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
								<div className="pf-reveal space-y-4">
									<p className="pf-display text-[clamp(1.4rem,3.4vw,2.2rem)] leading-snug text-[color:var(--pf-fg)]">
										Brands and schools can reach {first} through NIL Roster.
									</p>
									{contact}
									<div className="flex flex-wrap gap-2">
										{m.socials.map(s =>
											s.url ? (
												<a key={s.platform + s.handle} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[color:var(--pf-fg)] px-4 py-2 text-sm font-semibold text-[color:var(--pf-bg)] transition hover:bg-[var(--pf-brand)] hover:text-[var(--pf-ink)]">
													{s.platform} {s.handle}
												</a>
											) : (
												<span key={s.platform + s.handle} className="rounded-full border border-[color:var(--pf-fg-25)] px-4 py-2 text-sm text-[color:var(--pf-fg-90)]">
													{s.platform} {s.handle}
												</span>
											),
										)}
										{m.deckUrl && (
											<a href={m.deckUrl} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[var(--pf-accent)] px-4 py-2 text-sm font-semibold text-[color:var(--pf-fg)] hover:bg-[var(--pf-soft)]">
												Media kit ↗
											</a>
										)}
									</div>
								</div>
								<dl className="pf-reveal space-y-4 text-sm">
									{m.academics && (
										<div>
											<dt className="text-[11px] uppercase tracking-[.2em] text-[color:var(--pf-fg-50)]">Studies</dt>
											<dd className="mt-1 text-[color:var(--pf-fg-90)]">{[m.academics.school, m.academics.interests.join(', ')].filter(Boolean).join(' · ')}</dd>
										</div>
									)}
									{m.availability.length > 0 && (
										<div>
											<dt className="text-[11px] uppercase tracking-[.2em] text-[color:var(--pf-fg-50)]">Available</dt>
											<dd className="mt-1 text-[color:var(--pf-fg-90)]">{m.availability.join(' · ')}</dd>
										</div>
									)}
									{(m.collective || m.nilPolicyUrl) && (
										<div>
											<dt className="text-[11px] uppercase tracking-[.2em] text-[color:var(--pf-fg-50)]">NIL</dt>
											<dd className="mt-1 text-[color:var(--pf-fg-90)]">
												{m.collective}
												{m.nilPolicyUrl && (
													<>
														{m.collective ? ' · ' : ''}
														<a href={m.nilPolicyUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-[var(--pf-accent)] underline-offset-4">
															School NIL policy
														</a>
													</>
												)}
											</dd>
										</div>
									)}
								</dl>
							</div>
						</Chapter>
					)
				})}
			</div>
			{viewing !== null && m.posts[viewing] && (
				<PostViewer
					posts={m.posts}
					index={viewing}
					onClose={() => setViewing(null)}
					onStep={d => setViewing(v => (v === null ? v : (v + d + m.posts.length) % m.posts.length))}
				/>
			)}
			<footer className="flex items-center justify-between border-t border-[color:var(--pf-fg-10)] px-5 py-6 text-xs text-[color:var(--pf-fg-45)] sm:px-10">
				<span>{m.name}</span>
				<span>Made with NIL Roster</span>
			</footer>
		</div>
	)
}
