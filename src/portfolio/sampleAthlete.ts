import type { AthleteProfile } from '../types'

/** A drawn placeholder picture, so the example needs no real photo of anyone. */
function SAMPLE_PHOTO(a: string, b: string, label: string): string {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="800" height="1000" fill="url(#g)"/><g fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3">${Array.from({ length: 8 }, (_, i) => `<path d="M-50 ${200 + i * 90} C 250 ${120 + i * 80}, 520 ${320 + i * 70}, 860 ${180 + i * 85}"/>`).join('')}</g><text x="48" y="930" font-family="Georgia, serif" font-size="64" fill="#fff" fill-opacity=".9">${label}</text></svg>`
	return `data:image/svg+xml;base64,${btoa(svg)}`
}

/** A made-up adult college athlete used only to show the portfolio on the demo page. */
export const SAMPLE_PORTFOLIO_ATHLETE: AthleteProfile = {
	id: 'sample-portfolio-athlete',
	name: 'Jordan Reyes',
	school: 'Example State University',
	schoolLevel: 'College',
	level: 'college',
	sports: [{ sportName: 'Track & Field', positions: ['100m', '200m', '4x100'] }],
	location: 'Columbus, OH',
	social: { followers: 18400 },
	socialHandles: [
		{ platform: 'Instagram', handle: '@sample.sprinter' },
		{ platform: 'TikTok', handle: '@sample.sprinter' },
	],
	contentStyles: ['Training days', 'Race-day vlogs', 'Recovery tips'],
	personality: 'Calm before the gun, loud after it. Team first, always coaching the freshmen.',
	values: ['Discipline', 'Community', 'Faith'],
	timePerWeekHours: 6,
	professionalism: 'Polished',
	mediaKit: { heroImages: [], logos: [], brandColors: ['#1F6F5C'], samplePosts: ['Six weeks to conference: what a speed block looks like', 'Fueling between prelims and finals'] },
	performanceStory: {
		keyMilestones: ['Conference 200m champion', 'School record, 4x100 relay', 'All-academic team, two seasons'],
		currentFocus: 'Block starts and the last 40 meters of the 200.',
		futureGoals: ['National championship final', 'Coach youth sprinters back home'],
	},
	monetizationInterests: ['Sports nutrition', 'Local restaurants', 'Running shoes', 'Youth camps', 'Recovery'],
	physicalAttributes: { heightInches: 71, weightLbs: 168 },
	sportMetrics: [
		{ sport: 'Track & Field', metricName: '100m best', value: '10.31s', verifiedBy: 'FAT timing' },
		{ sport: 'Track & Field', metricName: '200m best', value: '20.88s' },
		{ sport: 'Track & Field', metricName: 'Races this season', value: '14' },
		{ sport: 'Track & Field', metricName: 'Top speed', value: '23.4 mph', verifiedBy: 'Vanta' },
	],
	trainingLog: {
		entries: [
			{ date: '2026-12-01', type: 'skill', description: 'Block starts', durationMinutes: 75 },
			{ date: '2026-12-03', type: 'strength', description: 'Lower body', durationMinutes: 60 },
			{ date: '2026-12-05', type: 'conditioning', description: 'Speed endurance', durationMinutes: 90 },
			{ date: '2026-12-08', type: 'recovery', description: 'Mobility and cold tub', durationMinutes: 45 },
		],
	},
	portfolio: {
		design: 'primetime',
		posts: [
			{ id: 'sample-post-1', kind: 'photo', src: SAMPLE_PHOTO('#1F6F5C', '#D9A521', 'Race day'), caption: 'Conference final. Lane 4.', createdAt: 0 },
			{ id: 'sample-post-2', kind: 'video', src: 'https://www.hudl.com/', caption: 'Season highlights on Hudl', createdAt: 0 },
			{ id: 'sample-post-3', kind: 'photo', src: SAMPLE_PHOTO('#13203B', '#1F6F5C', 'Youth clinic'), caption: 'Coaching the next group of sprinters back home.', createdAt: 0 },
			{ id: 'sample-post-4', kind: 'photo', src: SAMPLE_PHOTO('#D9A521', '#13203B', 'Recovery'), caption: 'Recovery day routine.', createdAt: 0 },
		],
	},
	gameFilm: [],
	academicProfile: { schoolName: 'Example State University', level: 'college', academicInterests: ['Kinesiology', 'Business'] },
	availability: [{ label: 'Weekends in the off-season' }],
	createdAt: 0,
}
