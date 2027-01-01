import type { AtlasEntity } from '../../atlas/types'
import { displayDomain } from '../../atlas/links'
import { useAtlasPreview } from '../../atlas/useAtlasPreview'
import { useInView } from '../../atlas/useInView'
import { EntityCover, EntityLogo } from './EntityArt'
import { ORG_TYPE_ONE, orgTypeOf } from '../../atlas/orgTypes'

const TONE: Record<string, string> = {
	positive: 'bg-[#2F5D46]/12 text-[#2F5D46] border-[#2F5D46]/25',
	neutral: 'bg-[#B08D57]/12 text-[#8A6A3B] border-[#B08D57]/30',
	caution: 'bg-[#7A1F2B]/10 text-[#7A1F2B] border-[#7A1F2B]/25',
}

export function toneClass(tone: string | undefined): string {
	return TONE[tone || 'neutral'] ?? TONE.neutral
}

type Props = { entity: AtlasEntity; selected?: boolean; index?: number; onOpen: (id: string) => void; onHover?: (id: string | null) => void }

export default function AtlasCard({ entity, selected, index = 0, onOpen, onHover }: Props) {
	const [ref, seen] = useInView<HTMLButtonElement>()
	const { preview, status } = useAtlasPreview(entity.website, seen)
	const domain = displayDomain(preview?.finalUrl || entity.website)
	return (
		<button
			ref={ref}
			type="button"
			onClick={() => onOpen(entity.id)}
			onMouseEnter={() => onHover?.(entity.id)}
			onMouseLeave={() => onHover?.(null)}
			onFocus={() => onHover?.(entity.id)}
			className={`atlas-card group block w-full overflow-hidden rounded-2xl border bg-[#FFFCF5] text-left transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-18px_rgba(19,32,59,.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57] ${selected ? 'border-[#B08D57] shadow-[0_0_0_2px_#B08D57]' : 'border-[#E3D8C3]'}`}
			style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
		>
			<div className="relative">
				<EntityCover entity={entity} image={preview?.image} className={status === 'loading' ? 'atlas-shimmer' : ''} />
				<span className="absolute left-3 top-3 rounded-full bg-[#FFFCF5]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.14em] text-[#13203B]">
					{ORG_TYPE_ONE[orgTypeOf(entity)]}
				</span>
				{entity.fitLabel && (
					<span className={`absolute right-3 top-3 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${toneClass(entity.fitTone)} bg-[#FFFCF5]/90`}>
						{entity.fitLabel}
					</span>
				)}
				<div className="absolute bottom-3 left-3 right-3 flex items-end gap-3">
					<EntityLogo entity={entity} icon={preview?.icon} size={44} />
					<div className="min-w-0">
						<div className="truncate font-serif text-lg font-semibold leading-tight text-[#FBF7EE] drop-shadow">{entity.name}</div>
						{entity.subtitle && <div className="truncate text-xs text-[#FBF7EE]/85">{entity.subtitle}</div>}
					</div>
				</div>
			</div>
			<div className="space-y-2 px-4 py-3">
				<p className="line-clamp-2 min-h-[2.5rem] text-sm text-[#13203B]/80">
					{preview?.description || entity.description || (status === 'loading' ? 'Reading their website…' : entity.place || 'Open to see their site, social and news.')}
				</p>
				<div className="flex items-center justify-between gap-2 text-xs text-[#13203B]/60">
					<span className="truncate">{entity.place || domain || ''}</span>
					<span className="flex items-center gap-2">
						{preview && preview.posts.length > 0 && <span className="rounded-full bg-[#F0E9DB] px-2 py-0.5 text-[11px] text-[#13203B]/80">{preview.posts.length} recent posts</span>}
						<span className="font-medium text-[#8A6A3B] transition group-hover:translate-x-0.5">Open ›</span>
					</span>
				</div>
			</div>
		</button>
	)
}
