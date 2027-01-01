import { useEffect } from 'react'

/** Names the browser tab for a page, and puts the previous title back on leaving. */
export function usePageTitle(title: string): void {
	useEffect(() => {
		const previous = document.title
		document.title = title
		return () => {
			document.title = previous
		}
	}, [title])
}
