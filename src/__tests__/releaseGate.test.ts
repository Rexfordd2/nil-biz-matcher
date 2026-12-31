import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const DIR = join(process.cwd(), '.github/workflows')
const workflows = readdirSync(DIR)
	.filter(name => /\.ya?ml$/.test(name))
	.map(name => ({ name, text: readFileSync(join(DIR, name), 'utf8') }))

describe('GitHub workflows', () => {
	it.each(workflows)('$name has no job-level "if" that reads secrets, which GitHub rejects', ({ text }) => {
		// Job keys sit four spaces in; step keys sit deeper.
		expect(text).not.toMatch(/^ {4}if:.*\bsecrets\b/m)
	})

	it('has one merge gate, and it runs types, tests and build', () => {
		const gates = workflows.filter(({ text }) => /^ {2}pull_request:/m.test(text) && /npm test\b/.test(text))
		expect(gates.map(gate => gate.name)).toEqual(['deploy-vercel.yml'])
		for (const command of ['npm run verify:lint', 'npm test', 'npm run build']) {
			expect(gates[0]!.text).toContain(command)
		}
	})
})

describe('landing copy', () => {
	it.each(['src/pages/Home.tsx', 'src/components/Resources.tsx'])('%s does not promise compliance', file => {
		const text = readFileSync(join(process.cwd(), file), 'utf8')
		expect(text).not.toMatch(/stay compliant|compliant from day one/i)
		expect(text).toContain('organize information for school or compliance review')
	})
})
