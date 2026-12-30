import clsx from 'clsx'
import { LEARN_SUBNAV } from '../../routes/appRoutes'

type Props = {
	currentPath: string
	onNavigate: (path: string) => void
}

/** Index tabs among the Learn & Support pages. */
export default function LearnSubnav({ currentPath, onNavigate }: Props) {
	return (
		<nav className="flex flex-wrap gap-2 no-print" aria-label="Learn and support section" data-testid="learn-subnav">
			{LEARN_SUBNAV.map((item) => {
				const active = currentPath === item.path
				return (
					<button
						key={item.path}
						type="button"
						data-testid={`learn-subnav-${item.slug}`}
						onClick={() => onNavigate(item.path)}
						className={clsx(
							'px-3 py-1.5 rounded-md text-sm border',
							active
								? 'bg-mid text-slate-900 font-semibold border-brand-brass/60'
								: 'bg-surface text-slate-700 border-border hover:bg-mid/60'
						)}
						aria-current={active ? 'page' : undefined}
					>
						{item.label}
					</button>
				)
			})}
		</nav>
	)
}
