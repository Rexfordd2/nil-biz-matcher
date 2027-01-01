import { useMemo, useState } from 'react'
import type { AthleteProfile, PortfolioSettings } from '../../types'
import PublicProfile from '../PublicProfile'
import AthletePortfolio from './AthletePortfolio'
import PortfolioStudio from './PortfolioStudio'
import { buildPortfolioModel } from '../../portfolio/model'
import { useFamilySettings } from '../../hooks/useFamilySettings'
import { isMinorsModeOn } from '../../utils/familySettings'

/** The public profile area: a lively portfolio page, or the printable one-page sheet. */
export default function ProfilePreview({ athlete, onPortfolioChange }: { athlete: AthleteProfile | null; onPortfolioChange?: (next: PortfolioSettings) => void }) {
	const [view, setView] = useState<'portfolio' | 'sheet'>('portfolio')
	const [family] = useFamilySettings()
	const minorsMode = isMinorsModeOn(family, athlete?.schoolLevel)
	const model = useMemo(() => (athlete ? buildPortfolioModel(athlete, { minorsMode, owner: true }) : null), [athlete, minorsMode])
	if (!athlete || !model) return <PublicProfile athlete={athlete} />
	return (
		<div className="space-y-4">
			<div className="no-print flex flex-wrap items-center gap-3">
				<div className="flex rounded-full border border-[#E3D8C3] bg-[#FFFCF5] p-0.5" role="group" aria-label="Preview style">
					<button type="button" aria-pressed={view === 'portfolio'} onClick={() => setView('portfolio')} className={`rounded-full px-4 py-1.5 text-sm font-medium ${view === 'portfolio' ? 'bg-[#13203B] text-[#FBF7EE]' : 'text-[#13203B]'}`}>
						Portfolio page
					</button>
					<button type="button" aria-pressed={view === 'sheet'} onClick={() => setView('sheet')} className={`rounded-full px-4 py-1.5 text-sm font-medium ${view === 'sheet' ? 'bg-[#13203B] text-[#FBF7EE]' : 'text-[#13203B]'}`}>
						Printable sheet
					</button>
				</div>
				<span className="text-xs text-[#13203B]/60">
					{view === 'portfolio' ? 'A preview of the page brands and schools would see. It is not published.' : 'One page you can save as a PDF.'}
				</span>
			</div>
			{view === 'portfolio' && onPortfolioChange && (
				<PortfolioStudio value={athlete.portfolio || {}} onChange={onPortfolioChange} fallbackColors={athlete.mediaKit?.brandColors} minorsMode={minorsMode} />
			)}
			{minorsMode && view === 'portfolio' && (
				<p className="no-print text-sm text-[#13203B]/75" data-testid="portfolio-minors-note">
					Minors' mode is on: your city and social profile links are left off this page.
				</p>
			)}
			{view === 'portfolio' ? <AthletePortfolio model={model} /> : <PublicProfile athlete={athlete} />}
		</div>
	)
}
