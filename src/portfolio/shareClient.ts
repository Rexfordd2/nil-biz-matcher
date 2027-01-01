import { supabase } from '../lib/supabaseClient'
import type { PortfolioModel } from './model'
import { MAX_SHARED_MODEL_BYTES, modelBytes, newShareSlug } from './shareModel'

/** Share links are off until the VITE_ENABLE_PORTFOLIO_SHARE switch is on and Supabase is set up. */
export function portfolioShareEnabled(): boolean {
	return import.meta.env.VITE_ENABLE_PORTFOLIO_SHARE === 'true' && Boolean(supabase)
}

export type MyShare = {
	slug: string
	viewCount: number
	updatedAt: string
	revoked: boolean
	minorsMode: boolean
	guardianApprovedBy?: string
}

export type ContactRequest = {
	id: string
	senderName: string
	senderRole: string
	organization?: string
	senderEmail: string
	message: string
	createdAt: string
	readAt?: string
}

async function uid(): Promise<string> {
	if (!supabase) throw new Error('Sharing needs an account. Sign in first.')
	const { data } = await supabase.auth.getUser()
	if (!data.user) throw new Error('Sign in to share your portfolio.')
	return data.user.id
}

export async function loadMyShare(): Promise<MyShare | null> {
	if (!supabase) return null
	const { data, error } = await supabase
		.from('portfolio_shares')
		.select('slug, view_count, updated_at, revoked_at, minors_mode, guardian_approved_by')
		.maybeSingle()
	if (error || !data) return null
	return {
		slug: data.slug,
		viewCount: data.view_count || 0,
		updatedAt: data.updated_at,
		revoked: Boolean(data.revoked_at),
		minorsMode: Boolean(data.minors_mode),
		guardianApprovedBy: data.guardian_approved_by || undefined,
	}
}

/** Creates the link, or updates the page behind the link the athlete already has. */
export async function publishShare(model: PortfolioModel, opts: { guardianApprovedBy?: string; existingSlug?: string }): Promise<string> {
	if (modelBytes(model) > MAX_SHARED_MODEL_BYTES) {
		throw new Error('This page is too big to share. Remove a few photos, or turn on cloud storage so photos load from there.')
	}
	if (model.minorsMode && !(opts.guardianApprovedBy && opts.guardianApprovedBy.trim().length >= 2)) {
		throw new Error("A parent or guardian needs to approve sharing first.")
	}
	const user_id = await uid()
	const slug = opts.existingSlug || newShareSlug()
	const { error } = await supabase!.from('portfolio_shares').upsert(
		{
			slug,
			user_id,
			model,
			minors_mode: model.minorsMode,
			guardian_approved_by: model.minorsMode ? opts.guardianApprovedBy!.trim().slice(0, 120) : null,
			guardian_approved_at: model.minorsMode ? new Date().toISOString() : null,
			revoked_at: null,
		},
		{ onConflict: 'user_id' },
	)
	if (error) throw new Error("The link couldn't be saved. Try again in a minute.")
	return slug
}

export async function turnOffShare(): Promise<void> {
	const user_id = await uid()
	const { error } = await supabase!.from('portfolio_shares').update({ revoked_at: new Date().toISOString() }).eq('user_id', user_id)
	if (error) throw new Error("The link couldn't be turned off. Try again.")
}

export async function listContactRequests(): Promise<ContactRequest[]> {
	if (!supabase) return []
	const { data, error } = await supabase
		.from('portfolio_contact_requests')
		.select('id, sender_name, sender_role, organization, sender_email, message, created_at, read_at')
		.order('created_at', { ascending: false })
		.limit(100)
	if (error || !data) return []
	return data.map(r => ({
		id: r.id,
		senderName: r.sender_name,
		senderRole: r.sender_role,
		organization: r.organization || undefined,
		senderEmail: r.sender_email,
		message: r.message,
		createdAt: r.created_at,
		readAt: r.read_at || undefined,
	}))
}

export async function markContactRead(id: string): Promise<void> {
	if (!supabase) return
	await supabase.from('portfolio_contact_requests').update({ read_at: new Date().toISOString() }).eq('id', id)
}

export async function deleteContactRequest(id: string): Promise<void> {
	if (!supabase) return
	await supabase.from('portfolio_contact_requests').delete().eq('id', id)
}
