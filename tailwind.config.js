/** @type {import('tailwindcss').Config} */

/*
 * NIL Roster "Reading Room" palette.
 * Ivory paper, navy ink, brass and oxblood: a collegiate library feel that stays
 * in the same family as Athlete Houze and Vanta (deep navy, warm metal accents).
 *
 * The slate and gray scales are retuned so every existing slate and gray class
 * lands on the same paper-to-ink ramp without touching each component.
 */
const ink = {
	50: '#F8F4EC', // ivory
	100: '#F0E9DB', // parchment
	200: '#E3D8C3', // hairline rule
	300: '#CDBFA6', // input border
	400: '#9C9282', // muted caption
	500: '#6F6B66',
	600: '#4D5466', // body secondary
	700: '#34405A', // body
	800: '#1F2B46',
	900: '#13203B', // ink navy
	950: '#0B1529'
}

export default {
	content: ['./index.html', './src/**/*.{ts,tsx}'],
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				slate: ink,
				gray: ink,
				background: '#F6F1E6', // reading-room paper
				surface: '#FFFCF5', // card stock
				border: '#E3D8C3', // hairline rule
				mid: '#F0E9DB', // parchment
				foreground: '#13203B', // ink navy
				brand: {
					// Keep existing keys for compatibility with classnames
					red: '#0E2347', // legacy alias -> Oxford navy
					redGlow: '#B08D57', // legacy alias -> brass
					navy: '#0E2347',
					gold: '#B08D57',
					brass: '#B08D57',
					brassDeep: '#8A6A3B',
					oxblood: '#7A1F2B',
					forest: '#2F5D46'
				},
				fit: {
					perfect: '#2F6B45',
					good: '#2D5B8C',
					stretch: '#A86A12',
					poor: '#8C8478'
				}
			},
			fontFamily: {
				serif: ['"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', '"Book Antiqua"', 'Georgia', 'serif'],
				sans: ['ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif']
			},
			boxShadow: {
				glow: '0 0 0 1px rgba(176, 141, 87, 0.55), 0 6px 18px rgba(14, 35, 71, 0.18)',
				paper: '0 1px 0 rgba(255, 255, 255, 0.7) inset, 0 1px 2px rgba(19, 32, 59, 0.06), 0 8px 24px -12px rgba(19, 32, 59, 0.18)'
			}
		}
	},
	plugins: []
}
