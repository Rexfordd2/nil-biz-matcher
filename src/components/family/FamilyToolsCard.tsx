import Button from '../ui/Button'
import MinorsModeSwitch from './MinorsModeSwitch'
import { FAMILY_PATHS } from '../../routes/appRoutes'

type Props = {
	onNavigate: (path: string) => void
	schoolLevel?: string | null
	/** Show the under-18 switch (Settings); Network shows links only. */
	showSwitch?: boolean
	testId?: string
}

/** Entry point to the family and protection tools from Settings and Network. */
export default function FamilyToolsCard({ onNavigate, schoolLevel, showSwitch, testId = 'family-tools-card' }: Props) {
	return (
		<section className="card card-ruled space-y-4" data-testid={testId}>
			<div className="space-y-1">
				<div className="eyebrow">Family & protection</div>
				<h3 className="headline text-xl">Your decision circle’s tools</h3>
				<p className="text-sm text-slate-700">
					Check an agent before you sign, look up your state’s high school rules, and print a family brief to keep.
				</p>
			</div>
			{showSwitch && <MinorsModeSwitch schoolLevel={schoolLevel} />}
			<div className="rule-double" aria-hidden="true" />
			<div className="flex flex-wrap gap-2">
				<Button variant="secondary" onClick={() => onNavigate(FAMILY_PATHS.agentCheck)} data-testid={`${testId}-agent-check`}>
					Agent check
				</Button>
				<Button variant="secondary" onClick={() => onNavigate(FAMILY_PATHS.stateRules)} data-testid={`${testId}-state-rules`}>
					State rules
				</Button>
				<Button onClick={() => onNavigate(FAMILY_PATHS.familyBrief)} data-testid={`${testId}-family-brief`}>
					Family brief
				</Button>
			</div>
		</section>
	)
}
