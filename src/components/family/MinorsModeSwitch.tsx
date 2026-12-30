import clsx from 'clsx'
import { useFamilySettings } from '../../hooks/useFamilySettings'
import { isMinorsModeAssumed, isMinorsModeOn } from '../../utils/familySettings'
import { MINORS_PRIVACY_NOTE } from '../../data/minorsMode'

type Props = {
	schoolLevel?: string | null
	compact?: boolean
}

/**
 * "Are you under 18?" yes/no. Switches on guardian prompts. Never asks for a birth date.
 * The answer is kept on this device only.
 */
export default function MinorsModeSwitch({ schoolLevel, compact }: Props) {
	const [settings, update] = useFamilySettings()
	const on = isMinorsModeOn(settings, schoolLevel)
	const assumed = isMinorsModeAssumed(settings, schoolLevel)

	const choice = (value: boolean, label: string, testId: string) => (
		<button
			type="button"
			data-testid={testId}
			aria-pressed={settings.underEighteen === value}
			onClick={() => update({ underEighteen: value })}
			className={clsx(
				'px-4 py-2 min-h-10 rounded-lg text-sm font-semibold border transition-colors',
				settings.underEighteen === value
					? 'bg-brand-navy text-[#FBF7EE] border-brand-navy'
					: 'bg-surface text-slate-800 border-slate-300 hover:border-brand-brass'
			)}
		>
			{label}
		</button>
	)

	return (
		<div className="space-y-3" data-testid="minors-mode-switch">
			<div className="flex flex-wrap items-center gap-3">
				<span className="font-serif text-lg text-slate-900" id="minors-mode-question">
					Are you under 18?
				</span>
				<div className="flex gap-2" role="group" aria-labelledby="minors-mode-question">
					{choice(true, 'Yes', 'minors-mode-yes')}
					{choice(false, 'No', 'minors-mode-no')}
				</div>
			</div>
			<p className="text-sm text-slate-700" data-testid="minors-mode-status">
				{on
					? assumed
						? 'Minors’ mode is on because your profile says middle or high school. Answer above to change it.'
						: 'Minors’ mode is on: guardian steps are added and outside sharing is kept private.'
					: 'Minors’ mode is off.'}
			</p>
			{!compact && (
				<p className="text-xs text-slate-600" data-testid="minors-privacy-note">
					{MINORS_PRIVACY_NOTE}
				</p>
			)}
		</div>
	)
}
