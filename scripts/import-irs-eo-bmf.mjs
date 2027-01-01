#!/usr/bin/env node
/**
 * Loads the IRS list of tax-exempt groups (Exempt Organizations Business Master File)
 * into the nonprofit_orgs table, for the Atlas nonprofit search.
 *
 * The IRS publishes one CSV per state at https://www.irs.gov/pub/irs-soi/eo_<state>.csv
 * (for example eo_ca.csv). The file is public information.
 *
 * Needs SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY in the environment.
 * Run after the 20270102_irs_nonprofits migration is applied.
 *
 *   node scripts/import-irs-eo-bmf.mjs --state OR
 *   node scripts/import-irs-eo-bmf.mjs --state OR,WA,CA
 *   node scripts/import-irs-eo-bmf.mjs --all
 *   node scripts/import-irs-eo-bmf.mjs --file path/to/eo_or.csv
 *   add --dry-run to read and count without writing
 */
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import Papa from 'papaparse'

export const IRS_BASE = 'https://www.irs.gov/pub/irs-soi'

export const STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'PR', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY']

export function stateFileUrl(state) {
	const st = String(state || '').toUpperCase()
	if (!STATES.includes(st)) throw new Error(`Unknown state: ${state}`)
	return `${IRS_BASE}/eo_${st.toLowerCase()}.csv`
}

function text(v, max = 200) {
	if (v == null) return null
	const s = String(v).trim().replace(/\s+/g, ' ')
	return s ? s.slice(0, max) : null
}

function amount(v) {
	if (v == null || String(v).trim() === '') return null
	const n = Number(String(v).trim())
	return Number.isFinite(n) ? Math.trunc(n) : null
}

/** One IRS CSV row to one nonprofit_orgs row, or null when the row can't be used. */
export function mapIrsRow(r, sourceFile) {
	const ein = String(r?.EIN ?? '').replace(/\D/g, '').padStart(9, '0')
	const name = text(r?.NAME, 300)
	if (!/^[0-9]{9}$/.test(ein) || ein === '000000000' || !name) return null
	return {
		ein,
		name,
		care_of: text(r.ICO),
		street: text(r.STREET),
		city: text(r.CITY, 80)?.toUpperCase() ?? null,
		state: text(r.STATE, 2)?.toUpperCase() ?? null,
		zip: text(r.ZIP, 10),
		subsection: text(r.SUBSECTION, 4),
		foundation: text(r.FOUNDATION, 4),
		ntee_code: text(r.NTEE_CD, 8)?.toUpperCase() ?? null,
		ruling: text(r.RULING, 8),
		asset_amount: amount(r.ASSET_AMT),
		income_amount: amount(r.INCOME_AMT),
		revenue_amount: amount(r.REVENUE_AMT),
		source_file: sourceFile,
	}
}

export function parseIrsCsv(csv, sourceFile) {
	const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true })
	const fields = parsed.meta?.fields || []
	if (!fields.includes('EIN') || !fields.includes('NAME')) throw new Error(`${sourceFile}: expected EIN and NAME columns, found ${fields.slice(0, 12).join(', ') || 'none'}`)
	const rows = []
	const seen = new Set()
	for (const r of parsed.data) {
		const m = mapIrsRow(r, sourceFile)
		if (!m || seen.has(m.ein)) continue
		seen.add(m.ein)
		rows.push(m)
	}
	return rows
}

function parseArgs(argv) {
	const out = { states: [], file: null, dryRun: false }
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i]
		if (a === '--state') out.states.push(...String(argv[++i] || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean))
		else if (a === '--all') out.states.push(...STATES)
		else if (a === '--file') out.file = argv[++i]
		else if (a === '--dry-run') out.dryRun = true
	}
	return out
}

async function upsertAll(client, rows, label) {
	const size = 1000
	for (let i = 0; i < rows.length; i += size) {
		const chunk = rows.slice(i, i + size)
		const { error } = await client.from('nonprofit_orgs').upsert(chunk, { onConflict: 'ein' })
		if (error) throw new Error(`${label}: ${error.message}`)
		process.stdout.write(`\r${label}: ${Math.min(i + size, rows.length)} of ${rows.length}`)
	}
	process.stdout.write('\n')
}

async function main() {
	const args = parseArgs(process.argv.slice(2))
	if (!args.file && args.states.length === 0) {
		console.log('Pick what to load: --state OR (or OR,WA), --all, or --file path/to/eo_xx.csv. Add --dry-run to only count.')
		process.exit(1)
	}
	let client = null
	if (!args.dryRun) {
		const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
		const key = process.env.SUPABASE_SERVICE_ROLE_KEY
		if (!url || !key) {
			console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.')
			process.exit(1)
		}
		const { createClient } = await import('@supabase/supabase-js')
		client = createClient(url, key, { auth: { persistSession: false } })
	}
	const jobs = args.file ? [{ label: args.file, load: () => readFile(args.file, 'utf8') }] : [...new Set(args.states)].map(st => ({ label: `eo_${st.toLowerCase()}.csv`, load: async () => {
		const res = await fetch(stateFileUrl(st))
		if (!res.ok) throw new Error(`${st}: the IRS site answered ${res.status}`)
		return res.text()
	} }))
	let total = 0
	for (const job of jobs) {
		const rows = parseIrsCsv(await job.load(), job.label)
		total += rows.length
		if (args.dryRun) console.log(`${job.label}: ${rows.length} groups (dry run, nothing written)`)
		else await upsertAll(client, rows, job.label)
	}
	console.log(`Done: ${total} groups${args.dryRun ? ' counted' : ' loaded'}.`)
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
	main().catch(e => {
		console.error(e instanceof Error ? e.message : e)
		process.exit(1)
	})
}
