import { useMemo, useState } from 'react'
import { CONTRACT_CHECK_NOTE, checkContract, type FlagLevel } from '../../business/contractCheck'

const TONE: Record<FlagLevel, string> = {
	high: 'border-[#7A1F2B]/30 bg-[#7A1F2B]/5',
	medium: 'border-[#B08D57]/40 bg-[#B08D57]/10',
	info: 'border-slate-200 bg-slate-50',
}
const LABEL: Record<FlagLevel, string> = { high: 'Look hard', medium: 'Ask about', info: 'Good to know' }

/** Reads a deal's text on this device and points out terms to ask about before signing. */
export default function ContractCheck({ minor }: { minor?: boolean }) {
	const [text, setText] = useState('')
	const [isMinor, setIsMinor] = useState(Boolean(minor))
	const flags = useMemo(() => (text.trim().length >= 40 ? checkContract({ text, minor: isMinor }) : []), [text, isMinor])

	return (
		<div className="space-y-5" data-testid="contract-check">
			<div className="card space-y-3 p-5">
				<div>
					<h2 className="headline text-xl">Contract check</h2>
					<p className="text-sm text-slate-600">Paste a deal or offer. It's read here on your device and not sent anywhere. You get the terms to ask about before anyone signs.</p>
				</div>
				<textarea value={text} onChange={e => setText(e.target.value.slice(0, 60000))} rows={10} placeholder="Paste the contract or the brand's message here" aria-label="Contract text" className="w-full rounded-xl border border-[#E3D8C3] bg-white px-3 py-2 text-sm text-slate-900" />
				<label className="flex items-center gap-2 text-sm text-slate-800">
					<input type="checkbox" checked={isMinor} onChange={e => setIsMinor(e.target.checked)} />
					The athlete is under 18
				</label>
			</div>
			{text.trim().length >= 40 && (
				<div className="space-y-3">
					<p className="text-sm font-medium text-slate-800">
						{flags.filter(f => f.level === 'high').length} to look hard at, {flags.filter(f => f.level === 'medium').length} to ask about.
					</p>
					{flags.length === 0 && <p className="text-sm text-slate-600">Nothing on the list stood out. Still read every line, and have a lawyer look at anything long-term.</p>}
					{flags.map(f => (
						<div key={f.id} className={`rounded-2xl border p-4 ${TONE[f.level]}`} data-testid={`flag-${f.id}`}>
							<div className="text-[11px] font-semibold uppercase tracking-[.18em] text-slate-500">{LABEL[f.level]}</div>
							<div className="mt-1 font-semibold text-slate-900">{f.title}</div>
							<p className="mt-1 text-sm text-slate-700">{f.why}</p>
							<p className="mt-1 text-sm text-slate-900">
								<span className="font-medium">Ask:</span> {f.ask}
							</p>
							{f.excerpt && <p className="mt-2 border-l-2 border-slate-300 pl-3 text-xs italic text-slate-600">{f.excerpt}</p>}
						</div>
					))}
				</div>
			)}
			<p className="text-xs text-slate-500">{CONTRACT_CHECK_NOTE}</p>
		</div>
	)
}
