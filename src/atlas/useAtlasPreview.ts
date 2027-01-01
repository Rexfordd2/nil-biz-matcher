import { useEffect, useState } from 'react'
import type { AtlasPreview } from './types'
import { fetchPreview, peekPreview } from './previewClient'

export type PreviewState = { status: 'idle' | 'loading' | 'ready' | 'none'; preview: AtlasPreview | null }

/** Loads a website preview once `enabled` turns true (for example, when a card scrolls into view). */
export function useAtlasPreview(url: string | undefined, enabled = true): PreviewState {
	const [state, setState] = useState<PreviewState>(() => {
		if (!url) return { status: 'none', preview: null }
		const cached = peekPreview(url)
		if (cached === undefined) return { status: 'idle', preview: null }
		return cached ? { status: 'ready', preview: cached } : { status: 'none', preview: null }
	})
	useEffect(() => {
		if (!url) {
			setState({ status: 'none', preview: null })
			return
		}
		const cached = peekPreview(url)
		if (cached !== undefined) {
			setState(cached ? { status: 'ready', preview: cached } : { status: 'none', preview: null })
			return
		}
		if (!enabled) return
		let alive = true
		setState({ status: 'loading', preview: null })
		fetchPreview(url).then(p => {
			if (alive) setState(p ? { status: 'ready', preview: p } : { status: 'none', preview: null })
		})
		return () => {
			alive = false
		}
	}, [url, enabled])
	return state
}
