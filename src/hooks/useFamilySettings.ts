import { useCallback, useEffect, useState } from 'react'
import {
	FAMILY_SETTINGS_EVENT,
	type FamilySettings,
	loadFamilySettings,
	saveFamilySettings,
} from '../utils/familySettings'

/** Shared family settings; every mounted component stays in step through a window event. */
export function useFamilySettings(): [FamilySettings, (patch: Partial<FamilySettings>) => void] {
	const [settings, setSettings] = useState<FamilySettings>(() => loadFamilySettings())

	useEffect(() => {
		if (typeof window === 'undefined') return
		const sync = () => setSettings(loadFamilySettings())
		window.addEventListener(FAMILY_SETTINGS_EVENT, sync)
		window.addEventListener('storage', sync)
		return () => {
			window.removeEventListener(FAMILY_SETTINGS_EVENT, sync)
			window.removeEventListener('storage', sync)
		}
	}, [])

	const update = useCallback((patch: Partial<FamilySettings>) => {
		const next = { ...loadFamilySettings(), ...patch }
		saveFamilySettings(next)
		setSettings(loadFamilySettings())
	}, [])

	return [settings, update]
}
