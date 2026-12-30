import { useFamilySettings } from '../../hooks/useFamilySettings'
import { isMinorsModeOn } from '../../utils/familySettings'
import { GUARDIAN_BANNER_TEXT } from '../../data/minorsMode'

/** Shown on deal-related learning pages while minors' mode is on. */
export default function GuardianBanner({ schoolLevel }: { schoolLevel?: string | null }) {
	const [settings] = useFamilySettings()
	if (!isMinorsModeOn(settings, schoolLevel)) return null
	return (
		<div
			role="note"
			data-testid="guardian-banner"
			className="rounded-lg border border-brand-oxblood/30 border-l-4 border-l-brand-oxblood bg-brand-oxblood/5 px-4 py-3 text-sm text-slate-800"
		>
			<span className="eyebrow !text-brand-oxblood mr-2">Parent or guardian</span>
			{GUARDIAN_BANNER_TEXT}
		</div>
	)
}
