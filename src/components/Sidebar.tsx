import clsx from 'clsx'

type Item = {
	key: string
	label: string
	path?: string
}

type Section = {
	title: string
	items: Item[]
}

export type SidebarProps = {
	/** Active parent destination id (highlights for all child routes). */
	current: string
	onSelect: (key: string, path?: string) => void
	sections: Section[]
}

export default function Sidebar({ current, onSelect, sections }: SidebarProps) {
	return (
		<aside className="card card-ruled !p-3 md:!p-4 h-full md:sticky md:top-24 md:h-auto" data-testid="app-sidebar">
			<nav className="space-y-5">
				{sections.map((section, si) => (
					<div key={`sec-${si}`}>
						<div className="eyebrow mb-2 px-3">{section.title}</div>
						<ul className="space-y-1">
							{section.items.map(it => (
								<li key={it.key}>
									<button
										type="button"
										data-testid={`nav-${it.key}`}
										onClick={() => onSelect(it.key, it.path)}
										className={clsx('nav-index-item font-serif text-[15px]')}
										aria-current={current === it.key ? 'page' : undefined}
									>
										{it.label}
									</button>
								</li>
							))}
						</ul>
					</div>
				))}
			</nav>
		</aside>
	)
}
