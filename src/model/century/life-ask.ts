import { capital } from './measure.ts'
import { endingOf, labelOf } from './notes.ts'
import type { Happening } from './setup.ts'
import type { Words } from './words.ts'

/** What one asks of an event that can be taken out of a future, and what the event is called once it is gone. */
const technologies: Record<string, string> = {
  'solar-largest-source': 'solar power had never become the largest source of electricity', 'perovskite-tandem-panels': 'nobody had made the tandem solar panel last', 'sodium-ion-grid-batteries': 'there had been no batteries made of salt', 'hundred-hour-storage': 'nobody could store electricity for days', 'intercontinental-power-cable': 'no power cable had joined two continents',
  'small-modular-reactors': 'nobody had built small reactors in series', 'fast-reactor-fuel-cycle': 'no reactor had run on recycled fuel', 'fusion-on-the-grid': 'fusion had never reached the grid', 'fusion-one-percent': 'fusion had stayed an experiment', 'enhanced-geothermal': 'nobody had drawn power from dry rock', 'low-emission-hydrogen': 'clean hydrogen had stayed too dear',
  'green-steel': 'steel had gone on being made with coal', 'near-zero-cement': 'nobody had found a cement without the carbon', 'synthetic-jet-fuel': 'aeroplanes had gone on burning oil', 'direct-air-capture': 'no machine had taken carbon out of the air', 'enhanced-rock-weathering': 'nobody had spread crushed rock on the fields', 'stratospheric-aerosols': 'nobody had dimmed the sunlight',
  'cheap-desalination': 'fresh water from the sea had stayed dear', 'lithium-from-old-batteries': 'old batteries had been thrown away', 'plastic-recycling-quarter': 'plastic had gone on being used once', 'room-temperature-superconductor': 'nobody had found the superconductor', 'space-solar-power': 'no power had been beamed down from orbit',
  'malaria-second-vaccine': 'there had been no second malaria vaccine', 'gene-drive-mosquitoes': 'nobody had released the altered mosquitoes', 'malaria-eradication': 'malaria had never been wiped out', 'tuberculosis-vaccine': 'there had been no new vaccine against tuberculosis', 'hiv-yearly-injection': 'there had been no yearly injection against HIV', 'hiv-cure': 'nobody had found a cure for HIV',
  'universal-influenza-vaccine': 'nobody had found one vaccine for every influenza', 'hundred-day-vaccine': 'a new vaccine had gone on taking a year', 'personal-cancer-vaccine': 'nobody had made a cancer vaccine for one patient at a time', 'cervical-cancer-elimination': 'cervical cancer had stayed common everywhere', 'alzheimer-prevention': 'nobody had found a medicine against Alzheimer’s disease', 'cholesterol-gene-edit': 'there had been no single infusion against cholesterol',
  'sickle-cell-injection': 'there had been no injection that cures sickle-cell disease', 'pig-organs': 'nobody had been given the organ of a pig', 'grown-organs': 'nobody had grown an organ', 'ageing-medicine': 'there had been no medicine against ageing', 'cell-rejuvenation': 'nobody had made old cells young', 'new-antibiotics': 'nobody had found new antibiotics', 'male-contraceptive': 'there had been no contraceptive for men',
  'fast-depression-treatment': 'nobody had found a lasting treatment for severe depression', 'polio-eradication': 'polio had never been wiped out', 'guinea-worm-eradication': 'Guinea worm had never been wiped out', 'measles-eradication': 'measles had never been wiped out', 'newborn-shield-vaccines': 'mothers had not been vaccinated for their babies', 'type-1-diabetes-cells': 'there had been no cells that cure type 1 diabetes', 'cheap-obesity-medicine': 'the medicine against obesity had stayed dear',
  'quantum-codebreaker': 'no quantum computer had broken the codes', 'quantum-chemistry': 'no quantum computer had designed a material', 'speech-implant': 'no implant had given anybody their speech back', 'elective-brain-implant': 'nobody in good health had been given a brain implant', 'three-thousand-languages': 'machines had gone on translating a hundred languages', 'sperm-whale-conversation': 'nobody had spoken with the whales',
  'household-humanoid': 'no robot had learned to do the housework', 'care-robot': 'no robot had learned to lift and wash the frail', 'robot-built-homes': 'homes had gone on being built by hand', 'orbital-computing': 'there had been no computers in orbit', 'moon-base': 'nobody had lived on the Moon', 'mars-landing': 'nobody had landed on Mars', 'mars-samples': 'no rock had been brought back from Mars', 'asteroid-mining': 'nobody had mined an asteroid', 'orbital-megawatt': 'no power had been beamed down from orbit',
  'driverless-trucks': 'lorries had kept their drivers', 'supersonic-airliner': 'no airliner had gone faster than sound again', 'sub-saharan-high-speed-rail': 'there had been no fast trains south of the Sahara', 'electric-air-taxis': 'the air taxis had stayed on the ground', 'cultivated-meat': 'grown meat had stayed dearer than chicken', 'nitrogen-fixing-cereals': 'no cereal had learned to make its own fertiliser', 'indoor-wheat': 'wheat had stayed in the fields', 'gene-edited-staples': 'nobody had sown gene-edited crops', 'self-cloning-hybrid-seed': 'no hybrid seed had cloned itself',
}
/** What a disaster is called in the middle of a question, by its kind and its place. */
const disasters: Record<string, string> = {
  'nankai-trough': 'great Nankai earthquake', 'tokyo-inland': 'Tokyo earthquake', 'kuril-trench': 'Hokkaido earthquake', istanbul: 'Istanbul earthquake', cascadia: 'Cascadia earthquake', 'southern-san-andreas': 'Los Angeles earthquake', 'himalaya-nepal': 'Nepal earthquake', 'hikurangi-wellington': 'Wellington earthquake', 'alpine-fault': 'Alpine Fault earthquake', tehran: 'Tehran earthquake', lima: 'Lima earthquake',
  'valparaiso-santiago': 'earthquake of central Chile', 'manila-west-valley': 'Manila earthquake', 'campi-flegrei': 'eruption of the Campi Flegrei', vesuvius: 'eruption of Vesuvius', 'mount-fuji': 'eruption of Mount Fuji', taupo: 'eruption of Taupō', yellowstone: 'eruption of Yellowstone', 'vei-7-eruption': 'great eruption', 'laki-fissure': 'eruption in Iceland', 'nyiragongo-goma': 'eruption above Goma', 'lake-kivu': 'gas from Lake Kivu',
  'rainier-lahar': 'mudflow from Mount Rainier', 'carrington-storm': 'great solar storm', 'miyake-event': 'particle storm from the Sun', 'california-megaflood': 'great flood of California', 'seine-paris': 'flood of the Seine', 'indus-monsoon-flood': 'flood of the Indus', 'himalaya-glacial-lake': 'flood from the glaciers of the Himalaya', 'libya-storm-dams': 'flood in eastern Libya', 'porto-alegre-flood': 'flood of southern Brazil', 'yangtze-flood': 'flood of the Yangtze',
  'great-earthquake': 'great earthquake', 'great-flood': 'great flood', 'great-storm': 'great storm', 'miami-hurricane': 'Miami hurricane', 'bengal-cyclone': 'great cyclone of Bengal', 'crete-tsunami': 'tsunami from Crete', 'asteroid-20-metres': 'asteroid', 'asteroid-50-metres': 'asteroid',
}
/** What one disaster is called inside a sentence. */
export const disasterNamed = (id: string): string => disasters[id] ?? 'disaster'
const goods: Record<string, string> = { oil: 'oil', gas: 'gas', grain: 'grain', fertilizer: 'fertiliser', chips: 'chips', copper: 'copper', magnets: 'rare earth magnets', batteries: 'batteries', medicine: 'medicines' }

const moves: Record<string, string> = { protest: 'protests by', repress: 'crackdown by', arm: 'weapons of', split: 'split in', fight: 'attack by', campaign: 'campaign by', bargain: 'talks with', settle: 'agreement with' }

/** A war that was being fought when the record begins (without.ts) has no number. Nobody can ask what if it had not begun: it can only end earlier. */
export const goingOn = (event: Happening): boolean => event.n < 0
const goingOnNamed = ({ event, words }: { event: Happening; words: Words }): string => {
  const place = event.places.map((iso3) => words.names[iso3] ?? iso3)
  return `the ${event.detail === 'war' ? 'war' : 'fighting'} ${place.length > 1 ? 'between' : 'in'} ${place.join(' and ')}`
}
/** What was taken out, with its year, after "without": "the coup in Mali in 2031", "the war in Sudan after 2025". */
export const missingIn = ({ event, words }: { event: Happening; words: Words }): string => `${missingOf({ event: event, words: words })} ${goingOn(event) ? 'after' : 'in'} ${event.year}`
/** What was taken out, as it stands over the answer: "Without the war between France and Mali, 2050". */
export const withoutSaid = ({ event, words }: { event: Happening; words: Words }): string => (goingOn(event) ? `${capital(goingOnNamed({ event: event, words: words }))} ends in ${event.year}` : `Without ${missingOf({ event: event, words: words })}, ${event.year}`)

/** A natural question for each kind of event that can be taken out. */
export function questionOf({ event, words }: { event: Happening; words: Words }): string {
  const { year } = event, place = event.places.map((iso3) => words.names[iso3] ?? iso3), actor = words.actors[event.actors?.[0] ?? '']?.short ?? words.actors[event.actors?.[0] ?? '']?.name ?? place[0]
  if (goingOn(event)) return `What if ${goingOnNamed({ event: event, words: words })} had ended in ${year}?`
  switch (event.type) {
    case 'pandemic': return event.about === 'engineered' ? `What if nobody had made the disease of ${year}?` : `What if the pandemic of ${year} had never come?`
    case 'epidemic': return `What if the slow epidemic of ${year} had never begun?`
    case 'nuclear-use': return `What if no nuclear weapon had been used in ${year}?`
    case 'ruin': case 'ai': return event.about === 'remote-work' ? 'What if no machine had learned the work of an office?' : event.about === 'robots' ? 'What if there had never been a billion robots?' : `What if no AI had escaped control in ${year}?`
    case 'interstate-war': case 'interstate-rise': return event.detail === 'ally' ? `What if ${place[0]} had stayed out of the war with ${place[1]}?` : `What if ${place[0]} and ${place[1]} had not gone to war in ${year}?`
    case 'interstate-end': {
      const { how, winner, loser } = endingOf({ event: event })!, [first, second] = [winner, loser].map((id) => words.names[id ?? ''] ?? id)
      return how === 'taken' ? `What if Taipei had not fallen in ${year}?` : how === 'ousted' ? `What if the government of ${second} had not fallen in ${year}?` : how === 'won' ? `What if ${first} had not won the war with ${second} in ${year}?` : `What if ${place[0]} and ${place[1]} had fought on after ${year}?`
    }
    case 'clash': return `What if nobody had fired between ${place[0]} and ${place[1]} in ${year}?`
    case 'war-start': case 'conflict-rise': return `What if there had been no civil war in ${place[0]} in ${year}?`
    case 'conflict-start': return `What if no fighting had started in ${place[0]} in ${year}?`
    case 'conflict-cool': return `What if the war in ${place[0]} had not cooled in ${year}?`
    case 'conflict-end': return `What if the fighting in ${place[0]} had gone on after ${year}?`
    case 'coup': return `What if there had been no coup in ${place[0]} in ${year}?`
    case 'coup-failed': return `What if nobody had tried a coup in ${place[0]} in ${year}?`
    case 'uprising': return `What if the people of ${place[0]} had stayed at home in ${year}?`
    case 'takeover': return `What if nobody had taken over ${place[0]} in ${year}?`
    case 'democracy-falls': return `What if ${place[0]} had stayed as free as it was before ${year}?`
    case 'democracy-rises': return `What if ${place[0]} had not become freer in ${year}?`
    case 'famine': return `What if there had been enough to eat in ${place[0]} in ${year}?`
    case 'shortage': return event.detail === 'harvest' ? `What if the harvests of ${year} had not failed?` : `What if there had been enough ${goods[event.about ?? ''] ?? 'goods'} in ${year}?`
    case 'slump': return place.length === 0 ? `What if the world slump of ${year} had never come?` : `What if there had been no slump in ${place[0]} in ${year}?`
    case 'hazard': return disasters[event.about ?? ''] ? `What if the ${disasters[event.about ?? '']} of ${year} had never come?` : `What if nothing had struck in ${year}?`
    case 'technology': return technologies[event.about ?? ''] ? `What if ${technologies[event.about ?? '']}?` : `What if one invention of ${year} had never come?`
    case 'move': switch (event.detail) {
      case 'protest': return `What if nobody had joined the protests by ${actor} in ${year}?`
      case 'repress': return `What if ${actor} had not cracked down in ${year}?`
      case 'arm': return `What if ${actor} had not bought weapons in ${year}?`
      case 'split': return `What if ${actor} had not split in ${year}?`
      case 'fight': return `What if ${actor} had not attacked in ${year}?`
      case 'campaign': return `What if there had been no campaign by ${actor} in ${year}?`
      case 'bargain': return `What if nobody had talked with ${actor} in ${year}?`
      case 'settle': return `What if ${actor} had signed nothing in ${year}?`
    }
  }
  return `What if ${year} had gone another way?`
}

/** The event as a thing that is missing: "the civil war in Colombia". */
export function missingOf({ event, words }: { event: Happening; words: Words }): string {
  const place = event.places.map((iso3) => words.names[iso3] ?? iso3), actor = words.actors[event.actors?.[0] ?? '']?.short ?? words.actors[event.actors?.[0] ?? '']?.name ?? place[0]
  if (goingOn(event)) return goingOnNamed({ event: event, words: words })
  switch (event.type) {
    case 'pandemic': return event.about === 'engineered' ? 'the epidemic that people made' : 'the pandemic'
    case 'epidemic': return 'the slow epidemic'
    case 'nuclear-use': return `the nuclear weapons used between ${place.join(' and ')}`
    case 'ruin': case 'ai': return event.about === 'remote-work' ? 'machines that do the work of an office' : event.about === 'robots' ? 'the billion robots' : 'the escape of an AI'
    case 'interstate-war': case 'interstate-rise': return event.detail === 'ally' ? `${place[0]} in the war with ${place[1]}` : `the war between ${place.join(' and ')}`
    case 'interstate-end': {
      const { how, winner, loser } = endingOf({ event: event })!, [first, second] = [winner, loser].map((id) => words.names[id ?? ''] ?? id)
      return how === 'taken' ? 'the fall of Taipei' : how === 'ousted' ? `the government that ${first} put in ${second}` : how === 'won' ? `the victory of ${first} over ${second}` : how === 'line' ? `the ceasefire between ${place.join(' and ')}` : `the peace between ${place.join(' and ')}`
    }
    case 'clash': return `the shooting between ${place.join(' and ')}`
    case 'war-start': case 'conflict-rise': return `the civil war in ${place[0]}`
    case 'conflict-start': return `the fighting in ${place[0]}`
    case 'conflict-cool': return `the lull in ${place[0]}`
    case 'conflict-end': return `the end of the fighting in ${place[0]}`
    case 'coup': case 'uprising': case 'famine': return `the ${event.type} in ${place[0]}`
    case 'coup-failed': return `the failed coup in ${place[0]}`
    case 'takeover': return `the seizure of ${place[0]}`
    case 'democracy-falls': return `the loss of freedom in ${place[0]}`
    case 'democracy-rises': return `the new freedom in ${place[0]}`
    case 'shortage': return event.detail === 'harvest' ? 'the failed harvests' : `the shortage of ${goods[event.about ?? ''] ?? 'goods'}`
    case 'slump': return place.length === 0 ? 'the world slump' : `the slump in ${place[0]}`
    case 'hazard': return `the ${disasters[event.about ?? ''] ?? 'disaster'}`
    case 'move': return `the ${moves[event.detail ?? ''] ?? 'move by'} ${actor}`
    default: return `“${labelOf({ event: event, words: words })}”`
  }
}

/** Why something is other than it was, in a few words: what the event that was taken out no longer did. "the army stayed home" follows "because". */
export function insteadOf({ event, iso3, words }: { event: Happening; /** Where the reader lives. */ iso3: string; words: Words }): string {
  const place = event.places.map((id) => words.names[id] ?? id), here = event.places.includes(iso3), one = here ? 'the country' : place[0]
  if (goingOn(event)) return `${event.detail === 'war' ? 'the war' : 'the fighting'} ended in ${event.year}`
  switch (event.type) {
    case 'pandemic': return ['the schools and the ports stayed open', 'the masks stayed in their boxes', 'the airports had an ordinary year'][event.year % 3]
    case 'epidemic': return 'the new disease never spread'
    case 'nuclear-use': return 'the weapons stayed where they were'
    case 'ruin': case 'ai': return event.about === 'remote-work' ? 'the offices kept their people' : event.about === 'robots' ? 'the work was left to people' : 'the machines went on obeying'
    case 'interstate-war': case 'interstate-rise': return here ? 'the army stayed home' : event.detail === 'ally' ? `${place[0]} stayed out of it` : `${place.join(' and ')} stayed at peace`
    case 'interstate-end': return endingOf({ event: event })?.how === 'taken' ? 'Taipei did not fall' : 'the war went on'
    case 'clash': return 'nobody fired'
    case 'war-start': case 'conflict-rise': case 'conflict-start': return `${one} stayed at peace`
    case 'conflict-cool': case 'conflict-end': return 'the fighting went on'
    case 'coup': return 'the officers stayed in their barracks'
    case 'coup-failed': return 'nobody tried'
    case 'uprising': return 'people stayed at home'
    case 'takeover': return `nobody took over ${one}`
    case 'democracy-falls': return `${one} stayed as free as it was`
    case 'democracy-rises': return `${one} did not become freer`
    case 'famine': return 'there was enough to eat'
    case 'shortage': return event.detail === 'harvest' ? 'the harvest came in' : `there was enough ${goods[event.about ?? ''] ?? 'of everything'}`
    case 'slump': return 'business went on'
    case 'hazard': return `the ${disasters[event.about ?? ''] ?? 'disaster'} never came`
    case 'technology': return technologies[event.about ?? ''] ?? 'one invention never came'
    default: return `there was no ${missingOf({ event: event, words: words }).replace(/^the /, '')}`
  }
}
