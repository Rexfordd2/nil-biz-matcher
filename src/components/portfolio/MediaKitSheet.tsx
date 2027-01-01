import type { PortfolioModel } from '../../portfolio/model'
import type { RateLine } from '../../business/rateCard'

type Props = {
	model: PortfolioModel
	/** The athlete's share link, when they have one. */
	link?: string
	/** Rate card lines the athlete chose to include. */
	rates?: RateLine[]
}

function money(n: number): string {
	return `$${n.toLocaleString('en-US')}`
}

/**
 * A one-page media kit for brands: who the athlete is, their audience, proof, brand colors
 * and how to reach them. Built only from the public portfolio, so it is safe to hand out.
 */
export default function MediaKitSheet({ model: m, link, rates = [] }: Props) {
	const t = m.tokens
	return (
		<div className="mx-auto max-w-[800px] bg-white p-8 text-[#111] print:p-0" data-testid="media-kit-sheet" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
			<header className="flex items-start justify-between gap-6 border-b-4 pb-5" style={{ borderColor: t.primary }}>
				<div>
					<p className="text-xs font-semibold uppercase tracking-[.25em]" style={{ color: t.primary }}>
						Media kit
					</p>
					<h1 className="mt-1 text-4xl font-bold leading-tight">{m.name}</h1>
					{m.sportsLine && <p className="mt-1 text-base">{m.sportsLine}</p>}
					{m.schoolLine && <p className="text-sm text-[#444]">{[m.schoolLine, m.location].filter(Boolean).join(' · ')}</p>}
				</div>
				{m.heroImage && <img src={m.heroImage} alt="" className="h-28 w-28 shrink-0 rounded-xl object-cover" />}
			</header>

			{m.focus && <p className="mt-5 text-[15px] leading-relaxed">{m.focus}</p>}

			<section className="mt-6 grid grid-cols-2 gap-6">
				<div>
					<h2 className="text-xs font-semibold uppercase tracking-[.2em] text-[#555]">Audience</h2>
					<ul className="mt-2 space-y-1 text-sm">
						{m.socials.map(s => (
							<li key={s.platform + s.handle}>
								<strong>{s.platform}</strong> {s.handle}
							</li>
						))}
						{m.stats
							.filter(s => s.label === 'Followers')
							.map(s => (
								<li key="followers">
									<strong>Total followers</strong> {s.value}
								</li>
							))}
						{m.socials.length === 0 && <li className="text-[#666]">Add social accounts on your profile.</li>}
					</ul>
				</div>
				<div>
					<h2 className="text-xs font-semibold uppercase tracking-[.2em] text-[#555]">By the numbers</h2>
					<ul className="mt-2 space-y-1 text-sm">
						{m.stats
							.filter(s => s.label !== 'Followers')
							.slice(0, 6)
							.map(s => (
								<li key={s.label}>
									<strong>{s.label}</strong> {s.value}
									{s.verifiedBy ? <span className="text-[#2f6b3a]"> · verified by {s.verifiedBy}</span> : null}
								</li>
							))}
					</ul>
				</div>
			</section>

			{(m.interests.length > 0 || m.traits.length > 0) && (
				<section className="mt-6">
					<h2 className="text-xs font-semibold uppercase tracking-[.2em] text-[#555]">Good fit for</h2>
					<p className="mt-2 text-sm">{[...m.interests, ...m.traits].slice(0, 12).join(' · ')}</p>
				</section>
			)}

			{m.proof.length > 0 && (
				<section className="mt-6">
					<h2 className="text-xs font-semibold uppercase tracking-[.2em] text-[#555]">Proof</h2>
					<ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
						{m.proof.map(p => (
							<li key={p.label}>
								<strong>{p.value}</strong> {p.label} <span className="text-[#666]">({p.source})</span>
							</li>
						))}
					</ul>
				</section>
			)}

			{m.references.length > 0 && (
				<section className="mt-6">
					<h2 className="text-xs font-semibold uppercase tracking-[.2em] text-[#555]">In their words</h2>
					{m.references.slice(0, 2).map((r, k) => (
						<blockquote key={k} className="mt-2 border-l-4 pl-3 text-sm italic" style={{ borderColor: t.primary }}>
							“{r.quote}” <span className="not-italic text-[#555]">{[r.name, r.role, r.organization].filter(Boolean).join(', ')}</span>
						</blockquote>
					))}
				</section>
			)}

			{rates.length > 0 && (
				<section className="mt-6">
					<h2 className="text-xs font-semibold uppercase tracking-[.2em] text-[#555]">Starting rates</h2>
					<table className="mt-2 w-full text-sm">
						<tbody>
							{rates.map(r => (
								<tr key={r.id} className="border-b border-[#eee]">
									<td className="py-1">{r.label}</td>
									<td className="py-1 text-right">
										{money(r.low)} to {money(r.high)} <span className="text-[#666]">{r.unit}</span>
									</td>
								</tr>
							))}
						</tbody>
					</table>
					<p className="mt-1 text-xs text-[#666]">Starting ranges. Final pricing depends on the deliverables and usage.</p>
				</section>
			)}

			<footer className="mt-8 flex items-end justify-between gap-6 border-t pt-4 text-sm">
				<div className="flex items-center gap-2">
					{[t.primary, t.secondary].map(c => (
						<span key={c} className="inline-block h-6 w-6 rounded-full border border-[#ddd]" style={{ background: c }} title={c} />
					))}
					<span className="text-xs text-[#666]">Brand colors {t.primary} and {t.secondary}</span>
				</div>
				<div className="text-right">
					{link ? (
						<>
							<div className="text-xs text-[#666]">Full portfolio and contact</div>
							<div className="font-semibold">{link}</div>
						</>
					) : (
						<div className="text-xs text-[#666]">Made with NIL Roster</div>
					)}
				</div>
			</footer>
		</div>
	)
}
