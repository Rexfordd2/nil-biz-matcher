/**
 * Recruiting Desk persistence.
 *
 * Local-first, like recruiting v2 (src/recruiting/v2/storage.ts): everything lives in this
 * browser's localStorage under one key. Reads and writes go through a small adapter so a
 * cloud sync can be added later without touching the components.
 */

import { DIVISIONS, RULE_SPORTS } from '../rules/calendar'
import type { DeskProfile, DeskStore, Offer, OfferInput, Visit, VisitInput } from './types'

export const DESK_STORAGE_KEY = 'recruiting_desk.store.v1'

export type DeskStorageAdapter = {
	read(): string | null
	write(value: string): void
	clear(): void
}

export function localStorageAdapter(key: string = DESK_STORAGE_KEY): DeskStorageAdapter {
	return {
		read() {
			try {
				return typeof localStorage === 'undefined' ? null : localStorage.getItem(key)
			} catch {
				return null
			}
		},
		write(value) {
			try {
				if (typeof localStorage !== 'undefined') localStorage.setItem(key, value)
			} catch {
				// storage full or blocked: keep working in memory
			}
		},
		clear() {
			try {
				if (typeof localStorage !== 'undefined') localStorage.removeItem(key)
			} catch {
				// ignore
			}
		},
	}
}

/** In-memory adapter for tests. */
export function memoryAdapter(initial: string | null = null): DeskStorageAdapter & { value: string | null } {
	const a = {
		value: initial,
		read: () => a.value,
		write: (v: string) => {
			a.value = v
		},
		clear: () => {
			a.value = null
		},
	}
	return a
}

const OFFER_DIVISIONS: ReadonlyArray<Offer['division']> = ['D1', 'D2', 'D3', 'NAIA', 'JUCO', 'Other']

export function emptyProfile(): DeskProfile {
	return {
		stage: null,
		gradYear: null,
		sport: null,
		targetDivision: 'D1',
		enrollStartYear: null,
		enrollStartTerm: 'fall',
		seasonsUsed: 0,
	}
}

export function emptyDeskStore(): DeskStore {
	return { version: 1, profile: emptyProfile(), offers: [], compareIds: [], visits: [], checklist: {} }
}

function num(v: unknown, fallback = 0): number {
	const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
	return Number.isFinite(n) ? n : fallback
}

function str(v: unknown): string {
	return typeof v === 'string' ? v : ''
}

/** Accept whatever is stored and return a well-formed store (bad data never crashes the desk). */
export function normalizeDeskStore(raw: unknown): DeskStore {
	const base = emptyDeskStore()
	if (!raw || typeof raw !== 'object') return base
	const r = raw as Partial<DeskStore>
	const p = (r.profile ?? {}) as Partial<DeskProfile>
	const profile: DeskProfile = {
		...base.profile,
		stage: p.stage === 'high_school' || p.stage === 'college' ? p.stage : null,
		gradYear: Number.isInteger(p.gradYear) ? (p.gradYear as number) : null,
		sport: RULE_SPORTS.some(x => x.id === p.sport) ? (p.sport as DeskProfile['sport']) : null,
		targetDivision: DIVISIONS.some(d => d.id === p.targetDivision) ? (p.targetDivision as DeskProfile['targetDivision']) : base.profile.targetDivision,
		enrollStartYear: Number.isInteger(p.enrollStartYear) ? (p.enrollStartYear as number) : null,
		enrollStartTerm: p.enrollStartTerm === 'spring' ? 'spring' : 'fall',
		seasonsUsed: Math.max(0, Math.min(4, Math.floor(num(p.seasonsUsed, 0)))),
	}
	const offers = Array.isArray(r.offers) ? r.offers.filter(o => o && typeof o.id === 'string').map(normalizeOffer) : []
	const ids = new Set(offers.map(o => o.id))
	return {
		version: 1,
		profile,
		offers,
		compareIds: Array.isArray(r.compareIds) ? r.compareIds.filter(id => ids.has(id)).slice(0, 4) : [],
		visits: Array.isArray(r.visits) ? r.visits.filter(v => v && typeof v.id === 'string').map(normalizeVisit) : [],
		checklist: r.checklist && typeof r.checklist === 'object' ? { ...r.checklist } : {},
	}
}

function normalizeOffer(o: Offer): Offer {
	return {
		id: o.id,
		school: str(o.school),
		division: OFFER_DIVISIONS.includes(o.division) ? o.division : 'Other',
		sport: str(o.sport),
		scholarshipPercent: Math.max(0, Math.min(100, num(o.scholarshipPercent))),
		costOfAttendance: Math.max(0, num(o.costOfAttendance)),
		revenueSharePerYear: Math.max(0, num(o.revenueSharePerYear)),
		revenueShareYears: Math.max(0, Math.floor(num(o.revenueShareYears))),
		nilEstimatePerYear: Math.max(0, num(o.nilEstimatePerYear)),
		rosterSpotGuaranteed: o.rosterSpotGuaranteed === 'yes' || o.rosterSpotGuaranteed === 'no' ? o.rosterSpotGuaranteed : 'unknown',
		contractYears: Math.max(0, Math.floor(num(o.contractYears))),
		buyoutTerms: str(o.buyoutTerms),
		notes: str(o.notes),
		createdAt: str(o.createdAt),
		updatedAt: str(o.updatedAt),
	}
}

function normalizeVisit(v: Visit): Visit {
	return {
		id: v.id,
		school: str(v.school),
		kind: v.kind === 'official' ? 'official' : 'unofficial',
		date: str(v.date),
		whoGoing: str(v.whoGoing),
		questions: str(v.questions),
		learned: str(v.learned),
		createdAt: str(v.createdAt),
		updatedAt: str(v.updatedAt),
	}
}

function newId(prefix: string): string {
	const rand =
		typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
			? crypto.randomUUID()
			: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
	return `${prefix}_${rand}`
}

/** Pure updates: each returns a new store. */
export const deskOps = {
	setProfile(store: DeskStore, patch: Partial<DeskProfile>): DeskStore {
		return { ...store, profile: { ...store.profile, ...patch } }
	},
	addOffer(store: DeskStore, input: OfferInput, now = new Date().toISOString(), id = newId('offer')): DeskStore {
		const offer = normalizeOffer({ ...input, id, createdAt: now, updatedAt: now })
		const compareIds = store.compareIds.length < 4 ? [...store.compareIds, id] : store.compareIds
		return { ...store, offers: [...store.offers, offer], compareIds }
	},
	updateOffer(store: DeskStore, id: string, patch: Partial<OfferInput>, now = new Date().toISOString()): DeskStore {
		return {
			...store,
			offers: store.offers.map(o => (o.id === id ? normalizeOffer({ ...o, ...patch, id, updatedAt: now }) : o)),
		}
	},
	removeOffer(store: DeskStore, id: string): DeskStore {
		return { ...store, offers: store.offers.filter(o => o.id !== id), compareIds: store.compareIds.filter(c => c !== id) }
	},
	toggleCompare(store: DeskStore, id: string): DeskStore {
		if (store.compareIds.includes(id)) return { ...store, compareIds: store.compareIds.filter(c => c !== id) }
		if (store.compareIds.length >= 4 || !store.offers.some(o => o.id === id)) return store
		return { ...store, compareIds: [...store.compareIds, id] }
	},
	addVisit(store: DeskStore, input: VisitInput, now = new Date().toISOString(), id = newId('visit')): DeskStore {
		return { ...store, visits: [...store.visits, normalizeVisit({ ...input, id, createdAt: now, updatedAt: now })] }
	},
	updateVisit(store: DeskStore, id: string, patch: Partial<VisitInput>, now = new Date().toISOString()): DeskStore {
		return {
			...store,
			visits: store.visits.map(v => (v.id === id ? normalizeVisit({ ...v, ...patch, id, updatedAt: now }) : v)),
		}
	},
	removeVisit(store: DeskStore, id: string): DeskStore {
		return { ...store, visits: store.visits.filter(v => v.id !== id) }
	},
	setChecklistItem(store: DeskStore, itemId: string, checked: boolean): DeskStore {
		return { ...store, checklist: { ...store.checklist, [itemId]: checked } }
	},
}

export function loadDeskStore(adapter: DeskStorageAdapter = localStorageAdapter()): DeskStore {
	const raw = adapter.read()
	if (!raw) return emptyDeskStore()
	try {
		return normalizeDeskStore(JSON.parse(raw))
	} catch {
		return emptyDeskStore()
	}
}

export function saveDeskStore(store: DeskStore, adapter: DeskStorageAdapter = localStorageAdapter()): void {
	adapter.write(JSON.stringify(store))
}

export function clearDeskStore(adapter: DeskStorageAdapter = localStorageAdapter()): void {
	adapter.clear()
}
