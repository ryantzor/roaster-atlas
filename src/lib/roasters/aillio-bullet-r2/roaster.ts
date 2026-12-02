// Aillio Bullet R2. Source: Aillio's "Maintaining the R2" guide.
// Time estimates are rough numbers, not the manufacturer's.
import type { MaintenanceTierInfo, Roaster } from '../types';

const BULLET_TIERS: MaintenanceTierInfo[] = [
	{ id: 'routine', label: 'Routine', cadence: 'Every session · 2–3 kg', color: '#00ffbf' },
	{ id: 'regular', label: 'Regular', cadence: 'Every 30 kg', color: '#7E78D2' },
	{ id: 'annual', label: 'Annual', cadence: 'Once a year', color: '#ff9f43' },
	{ id: 'as-needed', label: 'As needed', cadence: 'When triggered', color: '#ff5c7a' }
];

const R2_DOCS = 'https://docs.aillio.com/bullet-r2/operation/maintaining-the-r2';

export const BULLET_R2: Roaster = {
	id: 'aillio-bullet-r2',
	brand: 'Aillio',
	model: 'Bullet R2',
	owned: true,
	capacity: '1 kg induction drum',
	notes: [
		'Only maintain the R2 when it has completely cooled down.',
		'Leave it plugged in while it cools, so the fans keep cooling the electronics and IBTS.',
		'Roasting darker or more often means cleaning more often than these intervals.'
	],
	docsUrl: R2_DOCS,
	docsLabel: 'Full maintenance guide',
	tiers: BULLET_TIERS,
	videoLibraryUrl: 'https://docs.aillio.com/bullet-r2/videos',
	tasks: [
		{
			id: 'chaff-collector',
			name: 'Chaff Collector',
			tier: 'routine',
			interval: 'Every session',
			trigger: 'After every roast session, or every 2–3 kg roasted.',
			location: 'Back of the roaster',
			estMinutes: 3,
			tools: ['Trash bin', 'Vacuum (optional)'],
			steps: [
				'Grab the Pull Tab to release the Chaff Collector while holding it with your other hand.',
				'Hold the Chaff Collector over a trash bin and open the Chaff Collector Plug.',
				'Gently knock the collector to drop the chaff, or vacuum the inside.',
				'Check whether the Chaff Filter needs cleaning.'
			],
			video: {
				title: 'Cleaning the Impeller, Chaff Filter, & Chaff Collector',
				provider: 'vimeo',
				id: '1019316739'
			},
			docUrl: `${R2_DOCS}#chaff-collector`,
			parts: ['chaffCollector'],
			anchor: [0.98, 3.35, -2.0],
			view: [0.85, 0.35, -0.85]
		},
		{
			id: 'chaff-filter',
			name: 'Chaff Filter',
			tier: 'routine',
			interval: 'When discolored',
			trigger:
				'Check every session. Clean when the mesh looks black, brown, or dusty. FlowSense will also warn you.',
			location: 'Inside the Chaff Collector',
			estMinutes: 15,
			tools: ['Hot water', 'Baking soda or espresso backflush cleaner', 'Toothbrush'],
			steps: [
				'Gently twist the Chaff Filter to remove it.',
				'Soak it in hot water mixed with baking soda or espresso backflush cleaner.',
				'Scrub and poke the mesh with a toothbrush until it shows bare stainless steel.',
				'Rinse and dry fully before reassembling.'
			],
			tips: ['The R2 shows a Filter Clean Alert when airflow gets restricted.'],
			video: {
				title: 'Cleaning the Impeller, Chaff Filter, & Chaff Collector',
				provider: 'vimeo',
				id: '1019316739'
			},
			docUrl: `${R2_DOCS}#chaff-filter`,
			parts: ['chaffFilter'],
			anchor: [0.38, 3.14, -2.1],
			view: [0.45, 0.38, -1.0],
			reveal: 'explode'
		},
		{
			id: 'cooling-tray',
			name: 'Cooling Tray',
			tier: 'routine',
			interval: 'Every session',
			trigger: 'After every roast session, or every 2–3 kg roasted.',
			location: 'Front, under the door',
			estMinutes: 10,
			tools: ['Vacuum', 'Hot water', 'Baking soda', 'Toothbrush'],
			steps: [
				'Unplug the Cooling Fan Cable.',
				'Lift out the stainless steel Cooling Tray Basket.',
				'Vacuum or dump out the chaff.',
				'Take out the Cooling Tray Filter and check it.',
				'Soak and scrub the filter in hot water and baking soda.',
				'Rinse and dry before reassembling.'
			],
			video: { title: 'Cleaning the Cooling Tray', provider: 'vimeo', id: '1017354644' },
			docUrl: `${R2_DOCS}#cooling-tray`,
			parts: ['coolingTray'],
			anchor: [0.6, 1.02, 3.5],
			view: [0.35, 0.75, 1]
		},
		{
			id: 'impeller',
			name: 'Impeller',
			tier: 'regular',
			interval: 'Every 30 kg',
			trigger: 'Every 30 kg roasted, or sooner if you see oil buildup.',
			location: 'Back, behind the Chaff Collector',
			estMinutes: 20,
			tools: ['H2 hex key', 'Baking soda', 'Soft brush'],
			steps: [
				'Remove the Chaff Collector.',
				'Find the Impeller Set Screw and rotate it to face the Exhaust Port.',
				'Loosen the Impeller Set Screw (H2) and pull off the Impeller.',
				'Soak and gently brush the Impeller.',
				'Rinse, dry, and reinstall. Make sure it does not rub on the rubber seal.'
			],
			warnings: [
				'The Impeller is aluminum. Use a mild solution like baking soda, never strong acids or bases.',
				'Keep soaks short: cycle soak, scrub, rinse instead of leaving it in the bath.'
			],
			video: {
				title: 'Cleaning the Impeller, Chaff Filter, & Chaff Collector',
				provider: 'vimeo',
				id: '1019316739'
			},
			docUrl: `${R2_DOCS}#impeller`,
			parts: ['impeller'],
			anchor: [-0.12, 3.14, -2.1],
			view: [0.35, 0.4, -1.0],
			reveal: 'explode'
		},
		{
			id: 'drum-underside',
			name: 'Under the Drum',
			tier: 'regular',
			interval: 'Every 30 kg',
			trigger: 'Every 30 kg at minimum. A quick vacuum after each session keeps it easy.',
			location: 'Through the front Door, under the Drum',
			estMinutes: 5,
			tools: ['Vacuum with crevice tool', 'Screwdriver or spudger'],
			steps: [
				'Lift the Door.',
				'Vacuum the space underneath the Drum.',
				'Pick out any beans stuck between the Air Inlet and the Mica Tube with a screwdriver or spudger.'
			],
			warnings: ['Do not use compressed air or canned air at the front. It can damage the Mica Tube.'],
			docUrl: `${R2_DOCS}#drum`,
			parts: ['micaTube', 'drum'],
			anchor: [0, 2.13, 2.0],
			view: [0.25, -0.05, 1],
			reveal: 'xray'
		},
		{
			id: 'exhaust-pipe',
			name: 'Exhaust Pipe',
			tier: 'annual',
			interval: 'Yearly',
			trigger: 'Once a year.',
			location: 'Inside, along the top above the Drum',
			estMinutes: 20,
			tools: ['H3 hex key', 'Long blunt screwdriver', 'Soft brush'],
			steps: [
				'Remove the Front Plate and the Chaff Collector.',
				'Look inside the Exhaust Pipe for beans or chaff.',
				'Carefully pick out beans with a long, thin, blunt tool.',
				'Gently brush off dust inside the pipe.'
			],
			warnings: ['Do not remove the Exhaust Pipe itself. That can damage the heat insulation.'],
			docUrl: `${R2_DOCS}#exhaust-pipe`,
			parts: ['exhaustPipe'],
			anchor: [0, 4.22, 0.4],
			view: [1, 0.55, 0.2],
			reveal: 'xray'
		},
		{
			id: 'drum-removal',
			name: 'Drum Deep Clean',
			tier: 'annual',
			interval: 'Yearly',
			trigger: 'Once a year. Pull the Drum for full maintenance.',
			location: 'Center of the roaster',
			estMinutes: 60,
			tools: ['Aillio tool kit', 'Vacuum', 'Microfiber cloth'],
			steps: [
				'Removing the Drum means taking off several parts. Follow the official Drum Removal and Cleaning video step by step.',
				'With the Drum out, vacuum and wipe the drum cavity and Mica Tube area.',
				'On reassembly, run a mechanical check: about 1 mm between the Drum and Front Plate, and the Drum springs forward when you push the shaft back.'
			],
			tips: ['Check the Drum Pulley sits between the Squirrel Cage and Body without touching either side.'],
			video: { title: 'Drum Removal and Cleaning', provider: 'vimeo', id: '1078203006' },
			docUrl: `${R2_DOCS}#drum-1`,
			parts: ['drum'],
			anchor: [0.7, 3.6, 0.63],
			view: [0.9, 0.4, 0.75],
			reveal: 'explode'
		},
		{
			id: 'ibts-pcb',
			name: 'IBTS PCB',
			tier: 'annual',
			interval: 'Yearly',
			trigger: 'Inspect once a year for dust, residue, or moisture.',
			location: 'Under the IBTS Fan, behind the Control Module',
			estMinutes: 20,
			tools: ['Small Phillips screwdriver', 'Lint-free cloth'],
			steps: [
				'Remove the Control Module.',
				'Unscrew the two silver IBTS Fan screws and disconnect the fan cable.',
				'Remove the M1 × 4 mm silver screw from the IBTS PCB.',
				'Disconnect the black parallel IBTS Cable.',
				'Gently pull out the IBTS PCB and separate the IBTS Blade from the IBTS Lens.',
				'Inspect the PCB and Lens and wipe off contamination with a clean, dry, lint-free cloth.',
				'Reassemble in reverse order.'
			],
			docUrl: `${R2_DOCS}#ibts-pcb`,
			parts: ['ibtsPcb', 'controlHousing'],
			anchor: [-0.5, 3.8, 2.42],
			view: [-0.6, 0.9, 0.8],
			reveal: 'explode'
		},
		{
			id: 'ibts-lens',
			name: 'IBTS Lens',
			tier: 'as-needed',
			interval: 'FC < 195 °C',
			trigger: 'When IBTS First Crack temps drift below 195 °C (383 °F).',
			location: 'Back of the Front Plate',
			estMinutes: 10,
			tools: ['H2 + H3 hex keys', 'Cotton swabs', 'Isopropyl alcohol', 'Soft brush'],
			steps: [
				'Remove the Top Housing Screw (H2).',
				'Press down and pull to release the magnet.',
				'Gently brush the dust out of the Control Housing.',
				'Remove the Front Plate (H3).',
				'Flip the Front Plate over and clean the IBTS Lens with a cotton swab dipped in isopropyl alcohol.',
				'Reassemble everything.'
			],
			tips: ['While the Front Plate is off, wipe coffee residue off its inside face too.'],
			video: { title: 'Cleaning the IBTS', provider: 'vimeo', id: '1016969257' },
			docUrl: `${R2_DOCS}#ibts-lens`,
			parts: ['ibtsLens', 'frontPlate'],
			anchor: [-0.35, 3.83, 2.26],
			view: [1, 0.35, -0.35],
			reveal: 'explode'
		}
	]
};
