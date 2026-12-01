// Classic Probat L12 (12 kg gas shop roaster). Intervals come from Probat's L5/L12 shop
// roaster manual (maintenance + lubrication tables, in operating hours). Gas-burner and
// fan cleaning practice comes from Sweet Maria's L12 write-ups. Videos are Probat's official
// P-series service tutorials (the L12's successor), so details differ slightly.
import type { MaintenanceTierInfo, Roaster } from '../types';

const MANUAL =
	'https://media.exapro.com/product/2025/05/P250505247/75138b409dfb384ea0863f86e22e6017/probat-probatone-l-12-e-p250505247_10.pdf';
const SM_DEEP_CLEAN = 'https://library.sweetmarias.com/probat-l12-deep-clean/';
const SM_FAN = 'https://library.sweetmarias.com/cleaning-out-the-squirrel-cage/';
const P_SERIES = 'Probat P-series tutorial: same idea on the L12, hardware differs a bit.';

const PROBAT_TIERS: MaintenanceTierInfo[] = [
	{ id: 'daily', label: 'Daily', cadence: 'Every 8 h · end of day', color: '#00ffbf' },
	{ id: 'weekly', label: 'Weekly', cadence: 'Every 48 h', color: '#7E78D2' },
	{ id: 'monthly', label: 'Monthly', cadence: 'Every 200–300 h', color: '#ffd166' },
	{ id: 'yearly', label: 'Yearly', cadence: 'Every 2,000 h', color: '#ff9f43' },
	{ id: 'as-needed', label: 'As needed', cadence: 'When triggered', color: '#ff5c7a' }
];

export const PROBAT_L12: Roaster = {
	id: 'probat-l12',
	brand: 'Probat',
	model: 'L12',
	owned: false,
	capacity: '12 kg gas drum',
	notes: [
		'Let it cool, switch off the power and lock it out before any work. Close the gas valve for burner work.',
		'Intervals are in operating hours. At about 8 roasting hours a day, 48 h is about a week and 200 h is about a month.',
		'Chaff and creosote are the fire risk on this machine. Keep the chaff collector, fan and exhaust clean.',
		'Burner and gas fittings are specialist work.'
	],
	docsUrl: MANUAL,
	docsLabel: 'Probat L5/L12 manual (PDF)',
	videoLibraryUrl: 'https://www.youtube.com/playlist?list=PLLQaYsSiqF-Rzbfqv601ElgFVbXjK7Jxq',
	tiers: PROBAT_TIERS,
	tasks: [
		{
			id: 'l12-chaff-collector',
			name: 'Chaff Collector',
			tier: 'daily',
			interval: 'Every 8 h',
			trigger: 'Every 8 operating hours, or daily when you finish roasting.',
			location: 'Inspection flap (16), front of the base under the cooling sieve',
			estMinutes: 10,
			tools: ['Metal bin', 'Shop vacuum', 'Gloves'],
			steps: [
				'Let the roaster cool down, then switch off and lock out the power.',
				'Open the inspection flap (16) on the chaff collector (the "centriclone" under the cooling sieve).',
				'Scoop the chaff into a metal bin.',
				'Vacuum out what is left, including the corners of the flap opening.',
				'Close and latch the inspection flap.'
			],
			warnings: ['Chaff can hold embers for hours. Use a metal bin, never a plastic bag.'],
			docUrl: MANUAL,
			docLabel: 'Manual: maintenance table',
			parts: ['chaffCollector'],
			anchor: [0, 1.9, 2.35],
			view: [0.35, 0.15, 1]
		},
		{
			id: 'l12-cleaning-flap',
			name: 'Cleaning Flap Deposits',
			tier: 'daily',
			interval: 'Every 8 h',
			trigger: 'Every 8 operating hours, or daily when you finish roasting.',
			location: 'Cleaning flap (17), burner area, left side',
			estMinutes: 5,
			tools: ['Shop vacuum with crevice tool'],
			steps: [
				'With the roaster cold and locked out, open the cleaning flap (17).',
				'Vacuum out the deposits that have collected behind it.',
				'Close the cleaning flap.'
			],
			tips: [
				'The flap is also opened during warm-up (start-up steps 3 and 6 in the manual). Check that it is closed before roasting.'
			],
			docUrl: MANUAL,
			docLabel: 'Manual: maintenance table',
			parts: ['cleaningFlap'],
			anchor: [-2.95, 6.5, -1.0],
			view: [-1, 0.25, 0.5]
		},
		{
			id: 'l12-cooling-sieve',
			name: 'Cooling Sieve',
			tier: 'weekly',
			interval: 'Every 48 h',
			trigger: 'Every 48 operating hours. Do it sooner if cooling slows down or oil shows on the mesh.',
			location: 'Cooling sieve floor, front of the roaster',
			estMinutes: 15,
			tools: ['Cooling sieve cleaner (comes with the roaster)', 'Shop vacuum', 'Soft brush'],
			steps: [
				'Make sure the sieve is empty and the agitator is off.',
				'Work the cooling sieve cleaner across the perforated floor to clear blocked holes.',
				'Brush the loosened bits toward the center and vacuum them up.',
				'Wipe the sieve wall and the agitator arms.'
			],
			docUrl: MANUAL,
			docLabel: 'Manual: maintenance table',
			parts: ['coolingSieve'],
			anchor: [1.7, 7.8, 1.4],
			view: [0.35, 1.1, 0.8]
		},
		{
			id: 'l12-agitator-bearings',
			name: 'Agitator Bearings',
			tier: 'weekly',
			interval: 'Every 48 h',
			trigger: 'Oil every 48 operating hours.',
			location: 'Agitator hub, center of the cooling sieve',
			estMinutes: 5,
			tools: ['Oiler', 'Food-grade ISO VG 68 oil (e.g. Klüber Paraliq P40)', 'Rag'],
			steps: [
				'Stop the agitator and lock out the power.',
				'Apply food-grade ISO VG 68 oil to the agitator bearings with the oiler.',
				"Wipe off any extra oil so it can't drip onto coffee."
			],
			warnings: ['Only use food-grade oil here. It sits right above roasted coffee.'],
			docUrl: MANUAL,
			docLabel: 'Manual: lubrication schedule',
			parts: ['agitator'],
			anchor: [0, 8.55, 0.3],
			view: [0.45, 1.1, 0.9]
		},
		{
			id: 'l12-slipping-clutch',
			name: 'Agitator Slipping Clutch',
			tier: 'monthly',
			interval: 'Every 200 h',
			trigger: 'Check and, if needed, adjust every 200 operating hours.',
			location: 'Agitator drive, under the cooling sieve',
			estMinutes: 15,
			tools: ['Spring scale', 'Wrench set'],
			steps: [
				'Lock out the power.',
				'Hook a spring scale onto an agitator arm 200 mm from the center.',
				'Pull until the clutch slips. It should hold about 6 kp (~59 N).',
				'If it slips early or holds too hard, adjust the clutch and measure again.'
			],
			tips: ['The clutch lets the arms slip instead of breaking when something jams the sieve.'],
			docUrl: MANUAL,
			docLabel: 'Manual: lubrication schedule',
			parts: ['agitatorDrive'],
			anchor: [0, 6.4, 0.3],
			view: [0.55, 0.3, 1],
			reveal: 'explode'
		},
		{
			id: 'l12-exhaust-pipe',
			name: 'Exhaust Pipe to Stack',
			tier: 'monthly',
			interval: 'Every 200 h',
			trigger: 'Every 200 operating hours. Do it sooner if roasting dark or airflow drops.',
			location: 'Exhaust air pipe from the back of the roaster up to the stack',
			estMinutes: 60,
			tools: ['Duct brush on rods', 'Shop vacuum', 'Scraper', 'Gloves + mask'],
			steps: [
				'Lock out the roaster and let the pipe cool.',
				'Open the pipe at its clean-outs or joints.',
				'Brush and scrape out chaff and creosote all the way up to the stack.',
				'Vacuum the debris and reassemble every joint tightly.'
			],
			warnings: ["Creosote in the exhaust is the classic roastery fire. Don't stretch this interval."],
			video: {
				title: 'Cleaning of the exhaust air pipe',
				provider: 'youtube',
				id: 'GQJ9P0yd2Vo',
				note: P_SERIES
			},
			docUrl: MANUAL,
			docLabel: 'Manual: maintenance table',
			parts: ['exhaustPipe'],
			anchor: [-1.6, 1.7, -10.6],
			view: [-0.8, 0.35, -1]
		},
		{
			id: 'l12-burner-area',
			name: 'Burner Area',
			tier: 'monthly',
			interval: 'Every 200 h',
			trigger: 'Vacuum around the burner every 200 operating hours.',
			location: 'Under the drum, behind the right side shield',
			estMinutes: 20,
			tools: ['Shop vacuum', 'Screwdriver', 'Soft brush'],
			steps: [
				'Close the gas valve and lock out the power. Let it cool fully.',
				'Remove the side shield (the panel with the Probat logo) to reach the burner.',
				'Vacuum chaff, dust and bean fragments around the jets and burner tray.',
				'Refit the side shield before roasting.'
			],
			warnings: ['Always roast with both the side shield and the burner deflection shield in place.'],
			docUrl: SM_DEEP_CLEAN,
			docLabel: "Sweet Maria's L12 deep clean",
			parts: ['burner'],
			anchor: [2.2, 8.85, -2.4],
			view: [1, 0.25, 0.25],
			reveal: 'explode'
		},
		{
			id: 'l12-drive-chain',
			name: 'Drum Drive Chain',
			tier: 'monthly',
			interval: 'Every 300 h',
			trigger: 'Lubricate the drum drive chain every 300 operating hours.',
			location: 'Back of the roaster, behind the rear cover',
			estMinutes: 15,
			tools: ['Chain oil (commercial lubricating oil)', 'Rag', 'Socket set'],
			steps: [
				'Lock out the power.',
				'Remove the rear cover.',
				'Oil the drum drive chain along its length while turning the drum by hand.',
				'Wipe off the excess, check chain tension, and refit the cover.'
			],
			docUrl: MANUAL,
			docLabel: 'Manual: lubrication schedule',
			parts: ['driveChain'],
			anchor: [0.75, 9.2, -8.4],
			view: [0.45, 0.3, -1],
			reveal: 'explode'
		},
		{
			id: 'l12-roasting-fan',
			name: 'Roasting Fan (Squirrel Cage)',
			tier: 'monthly',
			interval: '~Every 200 h',
			trigger:
				"Not in Probat's table. Sweet Maria's cleans it periodically. Do it right away if the motor squeals or knocks.",
			location: 'Fan housing at the back, behind the rear cover',
			estMinutes: 90,
			tools: ['Hex keys', 'Putty knives', 'Wire brush', 'Shop vacuum'],
			steps: [
				'Lock out the power.',
				'Remove the motor: undo the mounting bolts and the three hex set screws on the fan flange (there is also a shaft key).',
				'Slide the motor out and unbolt the fan back cover.',
				'Scrape creosote and chaff off the squirrel cage and housing with putty knives and a wire brush.',
				'Vacuum everything, clean the back cover too, and reassemble. Check the set screws are tight.'
			],
			warnings: [
				'Built-up creosote in the fan is where embers smolder. Buildup also unbalances the fan and overloads the motor.'
			],
			video: {
				title: 'Cleaning of the roasting fan',
				provider: 'youtube',
				id: '7CdUy9hvNfs',
				note: P_SERIES
			},
			docUrl: SM_FAN,
			docLabel: "Sweet Maria's: cleaning the squirrel cage",
			parts: ['roastingFan'],
			anchor: [0, 5.6, -8.4],
			view: [0.35, 0.2, -1],
			reveal: 'explode'
		},
		{
			id: 'l12-drum-bearings',
			name: 'Drum Bearings',
			tier: 'yearly',
			interval: 'Every 2,000 h',
			trigger:
				'Regrease the front and rear drum bearings every 2,000 operating hours. Change the grease completely every 4,000 h.',
			location: 'Front bearing behind the front plate hub, rear bearing at the back',
			estMinutes: 45,
			tools: ['Grease gun', 'High-temp grease (e.g. Calypsol G203)', 'Rags'],
			steps: [
				'Lock out the power.',
				'Grease the front drum bearing at its fitting.',
				'Remove the rear cover and grease the rear drum bearing.',
				'Also regrease the other bearing points on the lubrication chart at 2,000 h.',
				'At 4,000 h, clean out the old grease and repack with fresh high-temp grease.'
			],
			video: {
				title: 'Greasing of the front bearing',
				provider: 'youtube',
				id: 'ykqx8Tucp9c',
				note: P_SERIES
			},
			docUrl: MANUAL,
			docLabel: 'Manual: lubrication schedule',
			parts: ['rearBearing', 'frontBearing'],
			anchor: [0, 12.6, -7.7],
			view: [0.7, 0.35, -1],
			reveal: 'xray'
		},
		{
			id: 'l12-burner-inspection',
			name: 'Burner Fitting Inspection',
			tier: 'yearly',
			interval: 'Every 2,000 h',
			trigger: 'Have a gas specialist inspect the burner fitting every 2,000 operating hours.',
			location: 'Gas train and burner, under the drum',
			estMinutes: 120,
			tools: ['Licensed gas technician'],
			steps: [
				'Book a qualified gas technician.',
				'They check the burner fitting, gas train, pressure monitor and safety shut-offs.',
				'Have them check the ignition electrode and flame monitoring while they are there.'
			],
			warnings: ['Gas work is for specialists only.'],
			video: { title: 'Replacing the electrodes', provider: 'youtube', id: 'sH0HzlVvgNA', note: P_SERIES },
			docUrl: MANUAL,
			docLabel: 'Manual: maintenance table',
			parts: ['burner'],
			anchor: [2.2, 8.85, -4.6],
			view: [1, 0.3, 0.1],
			reveal: 'explode'
		},
		{
			id: 'l12-chaff-trench',
			name: 'Under-Sieve Chaff Trench',
			tier: 'as-needed',
			interval: 'Weak airflow',
			trigger:
				"When airflow drops or the flame goes out switching from cooling back to the drum. Sweet Maria's does it quarterly.",
			location: 'Between the cooling sieve and the chaff collector',
			estMinutes: 60,
			tools: ['Bottle brush', 'Scraper', 'Shop vacuum'],
			steps: [
				'Lock out the power and lift off the cooling sieve.',
				'Clean the chaff and creosote off the plate under the sieve.',
				'Run a bottle brush through the trench between the sieve and the chaff collector, from above and from the chaff hatch below.',
				'Clean both sides of the chaff hatch doors, where chips and creosote build up.',
				'Refit the sieve.'
			],
			tips: ["Sweet Maria's found this was the biggest cause of their airflow problem."],
			docUrl: SM_DEEP_CLEAN,
			docLabel: "Sweet Maria's L12 deep clean",
			parts: ['chaffTrench'],
			anchor: [2.95, 6.35, 0.3],
			view: [0.9, 0.55, 0.7],
			reveal: 'explode'
		},
		{
			id: 'l12-burner-jets',
			name: 'Burner Jets & Igniter',
			tier: 'as-needed',
			interval: 'Weak flame',
			trigger:
				"When the flame struggles to light or burns uneven. Sweet Maria's did this as quarterly maintenance.",
			location: 'Burner jets under the drum',
			estMinutes: 120,
			tools: ['Sodium carbonate (washing soda)', 'Wire brush', 'Scouring pads', 'Wrenches'],
			steps: [
				'Close the gas valve, lock out the power, and remove the side shield.',
				'Unscrew the jet caps from their bases.',
				'Soak the caps overnight in a sodium carbonate solution.',
				'Scrub off the carbon with a wire brush and scouring pads, then rinse and dry.',
				'Reinstall the jets and check that the igniter (starter) sits in the right spot by the jets.',
				'Test-light and check for an even blue flame.'
			],
			docUrl: SM_DEEP_CLEAN,
			docLabel: "Sweet Maria's L12 deep clean",
			parts: ['burner'],
			anchor: [2.2, 8.85, -6.6],
			view: [1, 0.2, -0.2],
			reveal: 'explode'
		},
		{
			id: 'l12-drum-gap',
			name: 'Drum Gap Adjustment',
			tier: 'as-needed',
			interval: 'Scraping / chips',
			trigger:
				'Adjust if you hear scraping (gap too small) or bean fragments fall out of the drum (gap too large).',
			location: 'Front drum bearing housing',
			estMinutes: 30,
			tools: ['Hex socket key', 'Hook spanner 80/90', 'Heat gloves'],
			steps: [
				'Adjust with the roaster heated, because the gap changes with temperature.',
				'Loosen the three hex socket screws (A) on the front drum bearing.',
				'Turn the bearing housing with the hook spanner. Clockwise opens the gap, counter-clockwise closes it.',
				'Tighten the three screws again.'
			],
			warnings: ['This is done hot. Wear heat-resistant gloves.'],
			video: { title: 'Adjusting the drum gap', provider: 'youtube', id: 'jFH8xykdLTk', note: P_SERIES },
			docUrl: MANUAL,
			docLabel: 'Manual: drum gap',
			parts: ['frontBearing'],
			anchor: [0, 11.6, 0.55],
			view: [0.3, 0.15, 1]
		}
	]
};
