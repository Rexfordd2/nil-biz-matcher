/**
 * Five portfolio designs. Each sets the page's ground, type and hero art; the
 * athlete's own two brand colors are laid over whichever design they pick.
 */
export type DesignId = 'primetime' | 'frontpage' | 'mixtape' | 'letterman' | 'voltage'

export type PortfolioDesign = {
	id: DesignId
	name: string
	line: string
	bg: string
	fg: string
	/** Dark designs use light text on the brand color more often. */
	dark: boolean
	font: string
}

export const DESIGNS: PortfolioDesign[] = [
	{ id: 'primetime', name: 'Prime Time', line: 'Stadium lights. Big serif name, slow reveals.', bg: '#0B1428', fg: '#FBF7EE', dark: true, font: 'ui-serif, Georgia, "Times New Roman", serif' },
	{ id: 'frontpage', name: 'Front Page', line: 'A magazine cover about you. Paper, rules, headlines.', bg: '#F4EFE4', fg: '#16130E', dark: false, font: 'Didot, "Bodoni 72", "Bodoni MT", ui-serif, Georgia, serif' },
	{ id: 'mixtape', name: 'Mixtape', line: 'Street poster energy. Loud type, stickers, grain.', bg: '#0F0F10', fg: '#F3F3F1', dark: true, font: '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", Impact, sans-serif' },
	{ id: 'letterman', name: 'Letterman', line: 'Varsity heritage. Cream, stripes and a chenille patch.', bg: '#F2E9D8', fg: '#1E1A15', dark: false, font: 'Rockwell, "Roboto Slab", "American Typewriter", Georgia, serif' },
	{ id: 'voltage', name: 'Voltage', line: 'Electric night mode. Your colors glow and move.', bg: '#07070C', fg: '#EEEBFF', dark: true, font: 'Futura, "Avenir Next", "Century Gothic", "Trebuchet MS", sans-serif' },
]

export const DEFAULT_DESIGN: DesignId = 'primetime'

export function designById(id: unknown): PortfolioDesign {
	return DESIGNS.find(d => d.id === id) || DESIGNS[0]
}

/** Color pairs athletes can start from. Named by color only. */
export const COLOR_PRESETS: Array<{ name: string; primary: string; secondary: string }> = [
	{ name: 'Crimson and gold', primary: '#9E1B32', secondary: '#F1B82D' },
	{ name: 'Royal and silver', primary: '#1D4ED8', secondary: '#C0C6CF' },
	{ name: 'Forest and gold', primary: '#1F6F5C', secondary: '#D9A521' },
	{ name: 'Orange and navy', primary: '#E8590C', secondary: '#13203B' },
	{ name: 'Purple and gold', primary: '#5B2A86', secondary: '#F2C14E' },
	{ name: 'Black and volt', primary: '#111111', secondary: '#CCFF00' },
	{ name: 'Teal and coral', primary: '#0F8B8D', secondary: '#FF6F59' },
	{ name: 'Maroon and cream', primary: '#7A1F2B', secondary: '#F5F0E6' },
	{ name: 'Sky and black', primary: '#38BDF8', secondary: '#0B0B0B' },
	{ name: 'Brass and ink', primary: '#B08D57', secondary: '#13203B' },
]

export function hexColor(c: unknown): string | undefined {
	const s = typeof c === 'string' ? c.trim() : ''
	if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase()
	if (/^#[0-9a-f]{3}$/i.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toLowerCase()
	return undefined
}

function rgb(hex: string): [number, number, number] {
	const n = parseInt(hex.slice(1), 16)
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: [number, number, number]): string {
	return `#${[r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`
}

export function luminance(hex: string): number {
	const [r, g, b] = rgb(hex).map(v => {
		const c = v / 255
		return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
	})
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
	const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
	return (x + 0.05) / (y + 0.05)
}

export function mix(a: string, b: string, t: number): string {
	const [p, q] = [rgb(a), rgb(b)]
	return toHex([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t])
}

/** Moves a color toward the page's text color until it reads on the page. */
export function readableOn(color: string, bg: string, fg: string, min = 3): string {
	let c = color
	for (let t = 0.1; contrast(c, bg) < min && t <= 1; t += 0.1) c = mix(color, fg, t)
	return c
}

export function inkOn(color: string): string {
	return contrast('#ffffff', color) >= contrast('#111111', color) ? '#ffffff' : '#111111'
}

function alpha(hex: string, a: number): string {
	const [r, g, b] = rgb(hex)
	return `rgba(${r}, ${g}, ${b}, ${a})`
}

export type DesignTokens = {
	design: DesignId
	bg: string
	fg: string
	font: string
	primary: string
	secondary: string
	/** The brand color, adjusted so text in it reads on the page. */
	accentText: string
	accentInk: string
	accentSoft: string
	secondaryText: string
}

export const DEFAULT_PRIMARY = '#b08d57'

export function designTokens(designId: unknown, primaryIn?: unknown, secondaryIn?: unknown): DesignTokens {
	const d = designById(designId)
	const primary = hexColor(primaryIn) || DEFAULT_PRIMARY
	const secondary = hexColor(secondaryIn) || (d.dark ? '#fbf7ee' : '#13203b')
	return {
		design: d.id,
		bg: d.bg,
		fg: d.fg,
		font: d.font,
		primary,
		secondary,
		accentText: readableOn(primary, d.bg, d.fg),
		accentInk: inkOn(primary),
		accentSoft: alpha(primary, d.dark ? 0.2 : 0.14),
		secondaryText: readableOn(secondary, d.bg, d.fg),
	}
}
