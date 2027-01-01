import type { AthleteProfile } from '../types'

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
		{ sport: 'Track & Field', metricName: '100m best', value: '10.31s' },
		{ sport: 'Track & Field', metricName: '200m best', value: '20.88s' },
		{ sport: 'Track & Field', metricName: 'Races this season', value: '14' },
	],
	gameFilm: [],
	academicProfile: { schoolName: 'Example State University', level: 'college', academicInterests: ['Kinesiology', 'Business'] },
	availability: [{ label: 'Weekends in the off-season' }],
	createdAt: 0,
}
