import { useEffect, useMemo, useRef, useState } from 'react'
import type { AthleteProfile, PortfolioSettings } from '../../types'
import PublicProfile from '../PublicProfile'
import AthletePortfolio from './AthletePortfolio'
import PortfolioStudio from './PortfolioStudio'
import PortfolioShare from './PortfolioShare'
import { buildPortfolioModel } from '../../portfolio/model'
import { cloudPathOf } from '../../portfolio/cloudPath'
import { signCloudMedia } from '../../portfolio/cloudMedia'
import { useFamilySettings } from '../../hooks/useFamilySettings'
import { isMinorsModeOn } from '../../utils/familySettings'

/** Signed links for the athlete's cloud photos and videos, refreshed when the posts change. */
function useCloudMediaUrls(athlete: AthleteProfile | null): Record<string, string> {
	const paths = useMemo(() => (athlete?.portfolio?.posts || []).map(p => cloudPathOf(p?.src)).filter(Boolean) as string[], [athlete?.portfolio?.posts])
	const key = paths.join('|')
	const [urls, setUrls] = useState<Record<string, string>>({})
	useEffect(() => {
		if (!paths.length) return
		let live = true
		void signCloudMedia(paths).then(u => live && setUrls(prev => ({ ...prev, ...u })))
		return () => {
			live = false
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [key])
	return urls
}

/** The public profile area: a lively portfolio page, or the printable one-page sheet. */
export default function ProfilePreview({ athlete, onPortfolioChange }: { athlete: AthleteProfile | null; onPortfolioChange?: (next: PortfolioSettings) => void }) {
	const [view, setView] = useState<'portfolio' | 'sheet'>('portfolio')
	const [family] = useFamilySettings()
	const minorsMode = isMinorsModeOn(family, athlete?.schoolLevel)
	const mediaUrls = useCloudMediaUrls(athlete)
	const model = useMemo(() => (athlete ? buildPortfolioModel(athlete, { minorsMode, owner: true, mediaUrls }) : null), [athlete, minorsMode, mediaUrls])
	/** What a stranger would get from a share link: no device videos, cloud files signed by the server later. */
	const publicModel = useMemo(() => (athlete ? buildPortfolioModel(athlete, { minorsMode, keepCloudPaths: true }) : null), [athlete, minorsMode])
	const portfolioRef = useRef<HTMLDivElement>(null)
	if (!athlete || !model || !publicModel) return <PublicProfile athlete={athlete} />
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
					{view === 'portfolio' ? 'A preview of the page brands and schools would see. It is only shared if you make a link.' : 'One page you can save as a PDF.'}
				</span>
			</div>
			{view === 'portfolio' && onPortfolioChange && (
				<PortfolioStudio value={athlete.portfolio || {}} onChange={onPortfolioChange} fallbackColors={athlete.mediaKit?.brandColors} minorsMode={minorsMode} mediaUrls={mediaUrls} />
			)}
			{view === 'portfolio' && <PortfolioShare publicModel={publicModel} portfolioRef={portfolioRef} rawPortfolio={athlete.portfolio || {}} />}
			{minorsMode && view === 'portfolio' && (
				<p className="no-print text-sm text-[#13203B]/75" data-testid="portfolio-minors-note">
					Minors' mode is on: your city, social profile links and coaches' names are left off this page.
				</p>
			)}
			{view === 'portfolio' ? (
				<div ref={portfolioRef}>
					<AthletePortfolio model={model} />
				</div>
			) : (
				<PublicProfile athlete={athlete} />
			)}
		</div>
	)
}
