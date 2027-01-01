import './portfolio.css'
import { useEffect, useRef, useState } from 'react'
import type { PortfolioModel, PortfolioStat } from '../../portfolio/model'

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
		<section id={id} className="pf-chapter scroll-mt-20 border-t border-[#FBF7EE]/10 py-14 sm:py-20">
			<div className="pf-reveal mb-8 flex items-baseline gap-4">
				<span className="font-serif text-sm text-[var(--pf-accent)]">{String(n).padStart(2, '0')}</span>
				<h2 className="font-serif text-[clamp(1.8rem,5vw,3.2rem)] font-semibold leading-none tracking-tight text-[#FBF7EE]">{title}</h2>
			</div>
			{children}
		</section>
	)
}

type Props = { model: PortfolioModel; /** Shown above the page, for example "Example athlete". */ note?: string }

export default function AthletePortfolio({ model: m, note }: Props) {
	const root = useRef<HTMLDivElement>(null)
	useReveal(root)

	const chapters = [
		(m.focus || m.milestones.length || m.personality) && { id: 'story', title: 'Story' },
		m.stats.length > 0 && { id: 'numbers', title: 'By the numbers' },
		m.film.length > 0 && { id: 'film', title: 'Film' },
		(m.interests.length || m.traits.length || m.samplePosts.length || m.logos.length) && { id: 'brand', title: 'Brand' },
		{ id: 'work', title: 'Work with me' },
	].filter(Boolean) as Array<{ id: string; title: string }>

	const [first, ...rest] = m.name.split(' ')
	const marquee = [...m.interests, ...m.traits]

	return (
		<div ref={root} className="pf-root overflow-hidden rounded-3xl bg-[#0B1428] text-[#FBF7EE]" style={{ ['--pf-accent' as string]: m.accent, ['--pf-soft' as string]: m.accentSoft }} data-testid="athlete-portfolio">
			{note && <div className="bg-[var(--pf-accent)] px-4 py-2 text-center text-xs font-semibold tracking-wide text-[#0B1428]">{note}</div>}

			<header className="pf-hero relative flex min-h-[86vh] flex-col justify-end overflow-hidden px-5 pb-10 pt-24 sm:px-10 sm:pb-14">
				{m.heroImage ? (
					<img src={m.heroImage} alt="" className="pf-kenburns absolute inset-0 h-full w-full object-cover" />
				) : (
					<svg aria-hidden className="pf-lanes absolute inset-0 h-full w-full" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
						{Array.from({ length: 9 }).map((_, i) => (
							<path key={i} d={`M -50 ${120 + i * 55} C 250 ${60 + i * 52}, 520 ${200 + i * 48}, 860 ${110 + i * 56}`} fill="none" stroke="currentColor" strokeWidth={i === 4 ? 2.5 : 1} style={{ animationDelay: `${i * 120}ms` }} />
						))}
					</svg>
				)}
				<div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_80%_at_80%_10%,var(--pf-soft),transparent_60%),linear-gradient(to_top,#0B1428_8%,rgba(11,20,40,.55)_45%,rgba(11,20,40,.15))]" />
				<div aria-hidden className="pf-signature pointer-events-none absolute -right-6 top-6 select-none font-serif text-[clamp(10rem,38vw,26rem)] font-bold leading-none">
					{m.initials}
				</div>

				<div className="relative">
					<p className="pf-in text-[11px] font-semibold uppercase tracking-[.28em] text-[var(--pf-accent)]" style={{ animationDelay: '80ms' }}>
						{m.sportsLine || 'Athlete'}
					</p>
					<h1 className="mt-3 font-serif font-semibold leading-[.9] tracking-tight text-[#FBF7EE]">
						<span className="pf-in block text-[clamp(3rem,12vw,8rem)]" style={{ animationDelay: '160ms' }}>{first}</span>
						{rest.length > 0 && (
							<span className="pf-in block text-[clamp(3rem,12vw,8rem)] text-[var(--pf-accent)]" style={{ animationDelay: '260ms' }}>
								{rest.join(' ')}
							</span>
						)}
					</h1>
					<div className="pf-in mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#FBF7EE]/80" style={{ animationDelay: '380ms' }}>
						{m.schoolLine && <span>{m.schoolLine}</span>}
						{m.location && <span>{m.location}</span>}
					</div>
				</div>
				<div className="pf-scrollcue relative mt-10 flex items-center gap-3 text-xs uppercase tracking-[.2em] text-[#FBF7EE]/55">
					<span className="h-px w-10 bg-[#FBF7EE]/40" /> Scroll
				</div>
			</header>

			<nav aria-label="Chapters" className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-y border-[#FBF7EE]/10 bg-[#0B1428]/85 px-4 backdrop-blur sm:px-8">
				{chapters.map((c, i) => (
					<a key={c.id} href={`#${c.id}`} className="whitespace-nowrap px-3 py-3 text-xs font-medium text-[#FBF7EE]/70 transition hover:text-[#FBF7EE]">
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
										{m.focus && <p className="pf-reveal font-serif text-[clamp(1.35rem,3.2vw,2.1rem)] leading-snug text-[#FBF7EE]">Right now: {m.focus}</p>}
										{m.personality && <p className="pf-reveal max-w-xl text-base leading-relaxed text-[#FBF7EE]/75">{m.personality}</p>}
										{m.goals.length > 0 && (
											<div className="pf-reveal">
												<p className="text-[11px] uppercase tracking-[.2em] text-[#FBF7EE]/50">Where I'm headed</p>
												<p className="mt-2 text-lg text-[#FBF7EE]">{m.goals.join('  ·  ')}</p>
											</div>
										)}
									</div>
									{m.milestones.length > 0 && (
										<ol className="space-y-0">
											{m.milestones.map((ms, k) => (
												<li key={k} className="pf-reveal flex gap-4 border-l border-[var(--pf-accent)]/50 pb-6 pl-5" style={{ transitionDelay: `${k * 90}ms` }}>
													<span className="-ml-[27px] mt-1.5 h-3 w-3 shrink-0 rounded-full bg-[var(--pf-accent)] shadow-[0_0_0_4px_#0B1428]" />
													<span className="text-[15px] leading-relaxed text-[#FBF7EE]/90">{ms}</span>
												</li>
											))}
										</ol>
									)}
								</div>
							</Chapter>
						)
					if (c.id === 'numbers')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								<div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-[#FBF7EE]/10 sm:grid-cols-3 lg:grid-cols-4">
									{m.stats.map((s, k) => (
										<div key={k} className="pf-reveal bg-[#0B1428] p-5 sm:p-7" style={{ transitionDelay: `${k * 70}ms` }}>
											<div className="font-serif text-[clamp(2rem,6vw,3.4rem)] font-semibold leading-none text-[#FBF7EE]">
												<CountUp stat={s} />
											</div>
											<div className="mt-2 text-xs uppercase tracking-[.16em] text-[#FBF7EE]/55">{s.label}</div>
										</div>
									))}
								</div>
							</Chapter>
						)
					if (c.id === 'film')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								<div className="grid gap-3 sm:grid-cols-2">
									{m.film.map((f, k) => (
										<a key={k} href={f.url} target="_blank" rel="noopener noreferrer" className="pf-reveal group flex items-center justify-between rounded-2xl border border-[#FBF7EE]/15 p-5 transition hover:border-[var(--pf-accent)] hover:bg-[var(--pf-soft)]">
											<span>
												<span className="block text-[11px] uppercase tracking-[.18em] text-[#FBF7EE]/50">{f.platform}</span>
												<span className="mt-1 block text-lg font-semibold text-[#FBF7EE]">{f.label}</span>
											</span>
											<span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--pf-accent)] text-[#0B1428] transition group-hover:scale-110">▶</span>
										</a>
									))}
								</div>
							</Chapter>
						)
					if (c.id === 'brand')
						return (
							<Chapter key={c.id} n={n} id={c.id} title={c.title}>
								{marquee.length > 0 && (
									<div className="pf-marquee -mx-5 mb-10 overflow-hidden border-y border-[#FBF7EE]/10 py-5 sm:-mx-10" aria-label="Interests and values">
										<div className="pf-marquee-track flex w-max gap-10 whitespace-nowrap font-serif text-[clamp(1.5rem,4vw,2.6rem)] text-[#FBF7EE]/85">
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
											<p className="text-[11px] uppercase tracking-[.2em] text-[#FBF7EE]/50">Partnerships I'm open to</p>
											<div className="mt-3 flex flex-wrap gap-2">
												{m.interests.map(t => (
													<span key={t} className="rounded-full border border-[var(--pf-accent)]/60 bg-[var(--pf-soft)] px-3.5 py-1.5 text-sm text-[#FBF7EE]">{t}</span>
												))}
											</div>
										</div>
									)}
									{m.samplePosts.length > 0 && (
										<div className="pf-reveal">
											<p className="text-[11px] uppercase tracking-[.2em] text-[#FBF7EE]/50">Content I make</p>
											<ul className="mt-3 space-y-2">
												{m.samplePosts.map(s => (
													<li key={s} className="rounded-xl bg-[#FBF7EE]/5 px-4 py-3 text-sm text-[#FBF7EE]/85">{s}</li>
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
					return (
						<Chapter key={c.id} n={n} id={c.id} title={c.title}>
							<div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
								<div className="pf-reveal space-y-4">
									<p className="font-serif text-[clamp(1.4rem,3.4vw,2.2rem)] leading-snug text-[#FBF7EE]">
										Brands and schools can reach {first} through NIL Roster.
									</p>
									<div className="flex flex-wrap gap-2">
										{m.socials.map(s =>
											s.url ? (
												<a key={s.platform + s.handle} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#FBF7EE] px-4 py-2 text-sm font-semibold text-[#0B1428] transition hover:bg-[var(--pf-accent)]">
													{s.platform} {s.handle}
												</a>
											) : (
												<span key={s.platform + s.handle} className="rounded-full border border-[#FBF7EE]/25 px-4 py-2 text-sm text-[#FBF7EE]/90">
													{s.platform} {s.handle}
												</span>
											),
										)}
										{m.deckUrl && (
											<a href={m.deckUrl} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[var(--pf-accent)] px-4 py-2 text-sm font-semibold text-[#FBF7EE] hover:bg-[var(--pf-soft)]">
												Media kit ↗
											</a>
										)}
									</div>
								</div>
								<dl className="pf-reveal space-y-4 text-sm">
									{m.academics && (
										<div>
											<dt className="text-[11px] uppercase tracking-[.2em] text-[#FBF7EE]/50">Studies</dt>
											<dd className="mt-1 text-[#FBF7EE]/90">{[m.academics.school, m.academics.interests.join(', ')].filter(Boolean).join(' · ')}</dd>
										</div>
									)}
									{m.availability.length > 0 && (
										<div>
											<dt className="text-[11px] uppercase tracking-[.2em] text-[#FBF7EE]/50">Available</dt>
											<dd className="mt-1 text-[#FBF7EE]/90">{m.availability.join(' · ')}</dd>
										</div>
									)}
									{(m.collective || m.nilPolicyUrl) && (
										<div>
											<dt className="text-[11px] uppercase tracking-[.2em] text-[#FBF7EE]/50">NIL</dt>
											<dd className="mt-1 text-[#FBF7EE]/90">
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
			<footer className="flex items-center justify-between border-t border-[#FBF7EE]/10 px-5 py-6 text-xs text-[#FBF7EE]/45 sm:px-10">
				<span>{m.name}</span>
				<span>Made with NIL Roster</span>
			</footer>
		</div>
	)
}
