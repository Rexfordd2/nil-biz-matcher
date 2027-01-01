export const IRS_BASE: string
export const STATES: string[]
export type NonprofitRow = {
	ein: string
	name: string
	care_of: string | null
	street: string | null
	city: string | null
	state: string | null
	zip: string | null
	subsection: string | null
	foundation: string | null
	ntee_code: string | null
	ruling: string | null
	asset_amount: number | null
	income_amount: number | null
	revenue_amount: number | null
	source_file: string
}
export function stateFileUrl(state: string): string
export function mapIrsRow(r: Record<string, unknown>, sourceFile: string): NonprofitRow | null
export function parseIrsCsv(csv: string, sourceFile: string): NonprofitRow[]
