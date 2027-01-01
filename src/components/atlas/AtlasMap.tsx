import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import type { AtlasEntity } from '../../atlas/types'
import { monogram } from '../../atlas/visuals'

type Props = {
	entities: AtlasEntity[]
	selectedId?: string | null
	onSelect: (id: string) => void
	className?: string
}

function escapeHtml(s: string): string {
	return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function markerIcon(e: AtlasEntity, selected: boolean) {
	const size = selected ? 44 : 34
	const bg = e.kind === 'school' ? '#0E2347' : '#8A6A3B'
	const ring = selected ? '0 0 0 3px #FFFCF5, 0 0 0 6px #B08D57, 0 10px 24px rgba(19,32,59,.35)' : '0 0 0 2px #FFFCF5, 0 4px 10px rgba(19,32,59,.25)'
	const shape = e.kind === 'school' ? 'border-radius:10px' : 'border-radius:9999px'
	return L.divIcon({
		className: 'atlas-marker',
		html: `<div class="atlas-pin${selected ? ' atlas-pin--on' : ''}" style="width:${size}px;height:${size}px;${shape};background:${bg};box-shadow:${ring};color:#FBF7EE;display:flex;align-items:center;justify-content:center;font:600 ${selected ? 14 : 12}px/1 Georgia,serif;letter-spacing:.02em">${escapeHtml(monogram(e.name))}</div>`,
		iconSize: [size, size],
		iconAnchor: [size / 2, size / 2],
	})
}

function hasSize(map: L.Map): boolean {
	const size = map.getSize()
	return size.x > 0 && size.y > 0
}

function FitToPoints({ points, selected }: { points: Array<[number, number]>; selected?: [number, number] }) {
	const map = useMap()
	const key = points.map(p => p.join(',')).join('|')
	const fit = () => {
		if (points.length === 0 || !hasSize(map)) return
		try {
			if (points.length === 1) map.setView(points[0], 11, { animate: false })
			else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 12, animate: false })
		} catch {
			/* map not ready yet */
		}
	}
	useEffect(fit, [key, map]) // eslint-disable-line react-hooks/exhaustive-deps
	// The map can start hidden (phone card view). Refit once it gets a size.
	useEffect(() => {
		const el = map.getContainer()
		if (typeof ResizeObserver === 'undefined') return
		let had = hasSize(map)
		const ro = new ResizeObserver(() => {
			map.invalidateSize({ animate: false })
			const now = hasSize(map)
			if (now && !had) fit()
			had = now
		})
		ro.observe(el)
		return () => ro.disconnect()
	}, [map, key]) // eslint-disable-line react-hooks/exhaustive-deps
	useEffect(() => {
		if (!selected || !hasSize(map)) return
		try {
			map.flyTo(selected, Math.max(map.getZoom() || 4, 8), { duration: 0.6 })
		} catch {
			/* ignore */
		}
	}, [selected?.[0], selected?.[1], map]) // eslint-disable-line react-hooks/exhaustive-deps
	return null
}

export default function AtlasMap({ entities, selectedId, onSelect, className }: Props) {
	const pinned = useMemo(() => entities.filter(e => typeof e.lat === 'number' && typeof e.lng === 'number'), [entities])
	const points = useMemo(() => pinned.map(e => [e.lat!, e.lng!] as [number, number]), [pinned])
	const sel = pinned.find(e => e.id === selectedId)
	return (
		<div className={`atlas-map relative overflow-hidden rounded-2xl border border-[#E3D8C3] bg-[#F0E9DB] ${className ?? ''}`}>
			<MapContainer center={[39.8283, -98.5795]} zoom={4} scrollWheelZoom={false} className="h-full w-full" attributionControl>
				<TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
				<FitToPoints points={points} selected={sel ? [sel.lat!, sel.lng!] : undefined} />
				{pinned.map(e => (
					<Marker
						key={e.id}
						position={[e.lat!, e.lng!]}
						icon={markerIcon(e, e.id === selectedId)}
						zIndexOffset={e.id === selectedId ? 1000 : 0}
						eventHandlers={{ click: () => onSelect(e.id) }}
						keyboard
						title={e.name}
					>
						<Tooltip direction="top" offset={[0, -18]}>
							{e.name}
						</Tooltip>
					</Marker>
				))}
			</MapContainer>
			<div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex gap-3 rounded-full bg-[#FFFCF5]/90 px-3 py-1.5 text-[11px] font-medium text-[#13203B] shadow-sm">
				<span className="flex items-center gap-1.5">
					<span className="inline-block h-2.5 w-2.5 rounded-full bg-[#8A6A3B]" /> Businesses
				</span>
				<span className="flex items-center gap-1.5">
					<span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#0E2347]" /> Schools
				</span>
			</div>
			{pinned.length < entities.length && (
				<div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-full bg-[#FFFCF5]/90 px-3 py-1 text-[11px] text-[#13203B]/70 shadow-sm">
					{entities.length - pinned.length} without a map spot
				</div>
			)}
		</div>
	)
}
