import clsx from 'clsx'
import { RECRUITING_SUBNAV } from '../routes/appRoutes'

type Props = {
	currentPath: string
	onNavigate: (path: string) => void
}

/** Section nav among Recruiting tools, styled like the library index tabs. */
export default function RecruitingSubnav({ currentPath, onNavigate }: Props) {
	return (
		<nav className="-mx-1 overflow-x-auto" aria-label="Recruiting section" data-testid="recruiting-subnav">
			<div className="flex min-w-max gap-1 border-b border-border px-1">
				{RECRUITING_SUBNAV.map(item => {
					const active = currentPath === item.path
					return (
						<button
							key={item.path}
							type="button"
							data-testid={`recruiting-subnav-${item.key}`}
							onClick={() => onNavigate(item.path)}
							aria-current={active ? 'page' : undefined}
							className={clsx(
								'relative -mb-px whitespace-nowrap rounded-t-md border px-3 py-2 text-sm transition-colors',
								active
									? 'border-border border-b-surface bg-surface font-semibold text-brand-navy'
									: 'border-transparent text-slate-600 hover:bg-mid hover:text-slate-900'
							)}
						>
							{item.label}
						</button>
					)
				})}
			</div>
		</nav>
	)
}
