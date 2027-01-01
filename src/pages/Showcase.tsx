import { useEffect, useMemo, useRef, useState } from 'react'
import { navigate } from '../routes/RootRouter'
import Atlas from '../components/atlas/Atlas'
import AthletePortfolio from '../components/portfolio/AthletePortfolio'
import PortfolioStudio from '../components/portfolio/PortfolioStudio'
import PortfolioShare from '../components/portfolio/PortfolioShare'
import type { PortfolioSettings } from '../types'
import { buildPortfolioModel } from '../portfolio/model'
import { SAMPLE_PORTFOLIO_ATHLETE } from '../portfolio/sampleAthlete'

type View = 'atlas' | 'portfolio'

function viewFromUrl(): View {
	return new URLSearchParams(window.location.search).get('view') === 'portfolio' ? 'portfolio' : 'atlas'
}

/**
 * Signed-out look at the Atlas and the portfolio page, with example data only.
 * Works in every app mode so the design can be checked on a phone.
 */
export default function Showcase() {
	const [view, setView] = useState<View>(viewFromUrl)
	const [studio, setStudio] = useState<PortfolioSettings>(() => SAMPLE_PORTFOLIO_ATHLETE.portfolio || {})
	const model = useMemo(() => buildPortfolioModel({ ...SAMPLE_PORTFOLIO_ATHLETE, portfolio: studio }, { minorsMode: false, owner: true, sample: true }), [studio])
	const portfolioRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const meta = document.createElement('meta')
		meta.name = 'robots'
		meta.content = 'noindex'
		document.head.appendChild(meta)
		const prevTitle = document.title
		document.title = 'NIL Roster: Atlas and portfolio preview'
		return () => {
			meta.remove()
			document.title = prevTitle
		}
	}, [])

	function pick(next: View) {
		setView(next)
		window.history.replaceState({}, '', `/showcase?view=${next}`)
		window.scrollTo({ top: 0 })
	}

	const tab = (v: View) =>
		`rounded-full px-4 py-1.5 text-sm font-medium transition ${view === v ? 'bg-[#13203B] text-[#FBF7EE]' : 'text-[#13203B] hover:bg-[#F0E9DB]'}`

	return (
		<div className="light-theme min-h-screen bg-[#F6F1E6] text-[#13203B]">
			<header className="sticky top-0 z-[900] border-b border-[#E3D8C3] bg-[#F6F1E6]/90 backdrop-blur">
				<div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
					<button type="button" onClick={() => navigate('/')} className="font-serif text-lg font-semibold text-[#13203B]">
						NIL Roster
					</button>
					<div className="flex rounded-full border border-[#E3D8C3] bg-[#FFFCF5] p-0.5" role="group" aria-label="Preview">
						<button type="button" className={tab('atlas')} aria-pressed={view === 'atlas'} onClick={() => pick('atlas')}>
							Atlas
						</button>
						<button type="button" className={tab('portfolio')} aria-pressed={view === 'portfolio'} onClick={() => pick('portfolio')}>
							Portfolio
						</button>
					</div>
				</div>
			</header>
			<main className="mx-auto max-w-6xl px-4 py-5">
				{view === 'atlas' ? (
					<Atlas entities={[]} sampleOnly />
				) : (
					<div className="space-y-4">
						<PortfolioStudio value={studio} onChange={setStudio} fallbackColors={SAMPLE_PORTFOLIO_ATHLETE.mediaKit?.brandColors} demo />
						<PortfolioShare publicModel={model} portfolioRef={portfolioRef} rawPortfolio={studio} demo />
						<div ref={portfolioRef}>
							<AthletePortfolio model={model} note="Example athlete. A made-up profile to show the portfolio style." />
						</div>
					</div>
				)}
			</main>
		</div>
	)
}
