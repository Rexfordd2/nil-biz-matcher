import { Suspense, lazy, useEffect, useState } from 'react'
import { agentModeAvailable } from './availability'

const AgentModePanel = lazy(() => import('./AgentModePanel'))

/** Loads the Agent mode panel only once the switch says it is on. */
export default function AgentModeGate() {
	const [available, setAvailable] = useState(false)
	useEffect(() => {
		let alive = true
		void agentModeAvailable().then(on => {
			if (alive) setAvailable(on)
		})
		return () => {
			alive = false
		}
	}, [])
	if (!available) return null
	return (
		<Suspense fallback={null}>
			<AgentModePanel />
		</Suspense>
	)
}
