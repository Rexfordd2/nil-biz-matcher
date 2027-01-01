import { useMemo } from 'react'
import type { Business } from '../../types'
import { getAllContacts } from '../../recruiting/v2/storage'
import { fromBusiness, fromRecruitingContact } from '../../atlas/adapters'
import Atlas from './Atlas'

type Props = { businesses: Business[]; onFindBusinesses?: () => void; onFindSchools?: () => void; hints?: { area?: string; school?: string; sport?: string } }

/** The Atlas inside the signed-in app: the athlete's saved businesses and schools. */
export default function AtlasScreen({ businesses, onFindBusinesses, onFindSchools, hints }: Props) {
	const entities = useMemo(() => {
		let schools: ReturnType<typeof fromRecruitingContact>[] = []
		try {
			schools = getAllContacts().map(fromRecruitingContact)
		} catch {
			schools = []
		}
		return [...businesses.map(fromBusiness), ...schools]
	}, [businesses])
	return <Atlas entities={entities} onFindBusinesses={onFindBusinesses} onFindSchools={onFindSchools} hints={hints} />
}
