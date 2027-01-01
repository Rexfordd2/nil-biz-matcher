import { useEffect, useRef, useState } from 'react'

/** True once the element has come near the screen. Stays true after that. */
export function useInView<T extends Element>(rootMargin = '200px'): [React.RefObject<T>, boolean] {
	const ref = useRef<T>(null)
	const [seen, setSeen] = useState(false)
	useEffect(() => {
		if (seen) return
		const el = ref.current
		if (!el) return
		if (typeof IntersectionObserver === 'undefined') {
			setSeen(true)
			return
		}
		const io = new IntersectionObserver(
			entries => {
				if (entries.some(e => e.isIntersecting)) {
					setSeen(true)
					io.disconnect()
				}
			},
			{ rootMargin },
		)
		io.observe(el)
		return () => io.disconnect()
	}, [seen, rootMargin])
	return [ref, seen]
}
