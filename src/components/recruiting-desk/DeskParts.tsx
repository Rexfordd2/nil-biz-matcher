import type { PropsWithChildren, ReactNode } from 'react'
import { clsx } from 'clsx'

type SectionProps = PropsWithChildren<{
	id: string
	eyebrow: string
	title: string
	intro?: ReactNode
	actions?: ReactNode
	testId?: string
	className?: string
}>

/** A desk section: brass eyebrow, serif title, ruled card. */
export function DeskSection({ id, eyebrow, title, intro, actions, testId, className, children }: SectionProps) {
	return (
		<section id={id} className={clsx('card card-ruled space-y-4 p-4 sm:p-6', className)} data-testid={testId} aria-labelledby={`${id}-title`}>
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div className="min-w-0 space-y-1">
					<div className="eyebrow">{eyebrow}</div>
					<h3 id={`${id}-title`} className="font-serif text-xl font-semibold text-slate-900">
						{title}
					</h3>
				</div>
				{actions && <div className="flex flex-wrap gap-2">{actions}</div>}
			</header>
			{intro && <div className="text-sm leading-relaxed text-slate-700">{intro}</div>}
			{children}
		</section>
	)
}

type FieldProps = PropsWithChildren<{ label: string; htmlFor: string; hint?: string; className?: string }>

export function Field({ label, htmlFor, hint, className, children }: FieldProps) {
	return (
		<div className={clsx('space-y-1', className)}>
			<label htmlFor={htmlFor} className="block">
				{label}
			</label>
			{children}
			{hint && <p className="text-xs text-slate-500">{hint}</p>}
		</div>
	)
}

/** Oxblood note for things to watch. */
export function Caution({ children, testId }: PropsWithChildren<{ testId?: string }>) {
	return (
		<div className="rounded-lg border border-brand-oxblood/30 bg-brand-oxblood/5 px-3 py-2 text-sm text-brand-oxblood" role="note" data-testid={testId}>
			{children}
		</div>
	)
}

/** Brass-edged note for general guidance. */
export function Note({ children, testId }: PropsWithChildren<{ testId?: string }>) {
	return (
		<div className="rounded-lg border border-brand-brass/40 bg-mid/60 px-3 py-2 text-sm text-slate-700" role="note" data-testid={testId}>
			{children}
		</div>
	)
}

/** Parse a number typed into a form field; blank or junk becomes 0. */
export function toNumber(value: string): number {
	const n = Number(String(value).replace(/[$,\s]/g, ''))
	return Number.isFinite(n) ? n : 0
}
