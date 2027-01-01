import { useState } from 'react'
import type { AtlasEntity } from '../../atlas/types'
import { coverGradient, monogram } from '../../atlas/visuals'

/** The cover picture for a card or viewer: the site's own share image, or name-based art. */
export function EntityCover({ entity, image, className, tall }: { entity: AtlasEntity; image?: string; className?: string; tall?: boolean }) {
	const [broken, setBroken] = useState(false)
	const src = !broken ? image || entity.photoUrl : undefined
	return (
		<div className={`relative overflow-hidden ${tall ? 'aspect-[16/10]' : 'aspect-[16/9]'} ${className ?? ''}`} style={{ background: coverGradient(entity) }}>
			{src ? (
				<img
					src={src}
					alt=""
					loading="lazy"
					decoding="async"
					referrerPolicy="no-referrer"
					onError={() => setBroken(true)}
					className="atlas-img-in absolute inset-0 h-full w-full object-cover"
				/>
			) : (
				<div aria-hidden className="absolute inset-0 flex items-center justify-center">
					<span className="font-serif text-[clamp(2.5rem,8vw,4.5rem)] font-semibold tracking-tight text-[#FBF7EE]/90 drop-shadow-sm">{monogram(entity.name)}</span>
					<span className="absolute inset-0 opacity-[.14] [background-image:repeating-linear-gradient(45deg,#fff_0_1px,transparent_1px_12px)]" />
				</div>
			)}
			<div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B1428]/55 to-transparent" />
		</div>
	)
}

/** Small square logo: the business's own logo or site icon, else a monogram. */
export function EntityLogo({ entity, icon, size = 40 }: { entity: AtlasEntity; icon?: string; size?: number }) {
	const [broken, setBroken] = useState(false)
	const src = !broken ? entity.logoUrl || icon : undefined
	const radius = entity.kind === 'school' ? 'rounded-lg' : 'rounded-full'
	return (
		<span
			className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${radius} border border-[#E3D8C3] bg-[#FFFCF5] shadow-sm`}
			style={{ width: size, height: size }}
		>
			{src ? (
				<img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-[70%] w-[70%] object-contain" />
			) : (
				<span className="font-serif text-[13px] font-semibold text-[#13203B]">{monogram(entity.name)}</span>
			)}
		</span>
	)
}
