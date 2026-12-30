type CrestProps = {
	/** Rendered size in pixels (square). */
	size?: number
	className?: string
}

/**
 * NIL Roster crest: a navy shield with a brass rule and an "NR" monogram set in
 * the collegiate serif. Pure SVG, no external assets.
 */
export default function Crest({ size = 36, className }: CrestProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 40 44"
			role="img"
			aria-label="NIL Roster crest"
			className={className}
			data-testid="nil-roster-crest"
		>
			<path
				d="M20 1.5 37 6v15.5c0 10.4-7.2 17.7-17 21-9.8-3.3-17-10.6-17-21V6L20 1.5Z"
				fill="#0E2347"
				stroke="#B08D57"
				strokeWidth="1.5"
			/>
			<path
				d="M20 5 33.6 8.6v12.9c0 8.4-5.7 14.4-13.6 17.3C12.1 35.9 6.4 29.9 6.4 21.5V8.6L20 5Z"
				fill="none"
				stroke="#B08D57"
				strokeOpacity="0.45"
				strokeWidth="0.75"
			/>
			<path d="M9.5 15.5h21" stroke="#B08D57" strokeOpacity="0.7" strokeWidth="0.75" />
			<text
				x="20"
				y="28.5"
				textAnchor="middle"
				fontFamily="'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif"
				fontSize="12.5"
				fontWeight="600"
				letterSpacing="0.6"
				fill="#F6F1E6"
			>
				NR
			</text>
			<path d="M15 33.2c1.6.9 3.3 1.3 5 1.3s3.4-.4 5-1.3" stroke="#B08D57" strokeWidth="0.8" fill="none" />
		</svg>
	)
}

type WordmarkProps = {
	/** Show the small-caps line under the name (hidden on narrow screens by default). */
	showMotto?: boolean
	as?: 'h1' | 'div'
}

/** Crest + "NIL Roster" set in the serif, with an optional motto line. */
export function Wordmark({ showMotto = true, as = 'h1' }: WordmarkProps) {
	const Name = as
	return (
		<div className="flex items-center gap-3">
			<Crest size={34} />
			<div className="leading-none">
				<Name className="headline text-[1.45rem] md:text-2xl leading-none">NIL Roster</Name>
				{showMotto && (
					<div className="eyebrow mt-1 hidden sm:block" data-testid="nil-roster-motto">
						Recruiting · NIL · Career
					</div>
				)}
			</div>
		</div>
	)
}
