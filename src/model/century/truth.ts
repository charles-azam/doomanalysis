/** What has to be so in a century before a sentence may be said of it. A sentence that names a length of time, compares, or supposes something of a country has its line here. */
export type Facts = {
  /** The year it speaks of, and how many years the account still has after it. */
  year: number; left: number; stopped: boolean
  /** The people of the world that year. */
  people: number
  /** How many died of what it tells. */
  dead?: number
  /** The part of all the people alive that died of it. */
  gone?: number
  /** Of two states in a nuclear war, how many have such weapons. */
  armed?: number
  /** The part of a country's people that an epidemic took. */
  share?: number
  /** A famine: how many years it covers, the income of its country, the worst fighting inside the country while it lasts (0 none, 1 in part of it, 2 a war), and whether another state is at war with it. */
  hungry?: number; income?: number; fighting?: number; attacked?: boolean
  /** How free a country is after a turn, from 0 to 1, and how free it was before it. */
  free?: number; was?: number
  /** Whether the world produced more for each person at the end than at the start. */
  richer?: boolean
  /** Whether the defeat that it tells broke an organisation of the side that lost. */
  broken?: boolean
  /** Whether Beijing governs Taiwan by then. */
  island?: boolean
  /** Two countries that do not touch. */
  far?: boolean
  /** The years between the event that a sentence goes back to and the one it tells. */
  since?: number
  /** How many years a war went on. */
  lasted?: number
  /** The first weeks of a civil war, from the file of its country, which speaks of nothing else. */
  opening?: boolean
}
type Need = (facts: Facts) => boolean
const time = (years: number): Need => ({ left }) => left >= years
/** Nothing is so “to this day” in a book that stops half-way. */
const whole: Need = ({ stopped }) => !stopped
const all = (...needs: Need[]): Need => (facts) => needs.every((need) => need(facts))
const deadly = (from: number, to = Infinity): Need => ({ dead }) => dead === undefined || (dead >= from && dead < to)
/** Hardly anybody was left, or about half of the world was. */
const nobody: Need = ({ gone }) => (gone ?? 0) >= 0.85, many: Need = ({ gone }) => gone === undefined || gone < 0.85
/** Both sides of a war have nuclear weapons, or allies that do. */
const both: Need = ({ armed }) => armed === undefined || armed >= 2

/** So many years at least, or at most, lie between what it remembers and what it tells. */
const after = (from: number, to = Infinity): Need => ({ since }) => since === undefined || (since >= from && since <= to)

/** So many years, at least and at most, from the first year of a war to its last. */
const fought = (from: number, to = Infinity): Need => ({ lasted }) => lasted !== undefined && lasted >= from && lasted <= to

/** Of a famine, and of nothing else. */
const poor: Need = ({ income }) => (income ?? Infinity) < 6000
const torn: Need = ({ fighting }) => fighting === 2
const unhurt: Need = ({ fighting, attacked }) => fighting === 0 && attacked === false
const long: Need = ({ hungry }) => (hungry ?? 0) >= 2
/** Fighting somewhere in the country while it starves. */
const unsafe: Need = ({ fighting, attacked }) => (fighting ?? 0) >= 1 || attacked === true
const shut: Need = ({ was }) => (was ?? 1) < 0.3
const voted: Need = ({ was }) => (was ?? 0) >= 0.4
/** Whether there had been votes, courts and papers that somebody in power had to fear. */
const feared: Need = ({ was }) => (was ?? 0) >= 0.25

/** The words of two countries that touch. */
export const land = /border|patrol|slept near|\bmaps?\b|bridge|surveyor|far bank|ground was|front|\btrains?\b|railway|started\.|places from which|farmers|within sight|road between|armies|artillery|minefield|had been mined|villages|dug |shells|\bhill\b|over the river|closed from both sides|across the line|walked with a stick|positions/i
const formosan = /Taiwan(?! Strait)|Taipei|Kaohsiung|Keelung|Hsinchu|Kinmen|Pratas/
const needs: [RegExp, Need][] = [
  // Years left in the book.
  [/examined every year|which took four years|blamed for it for years|ill for years|For years (passengers|people|the|its|visitors)\b/, time(4)], [/advised against it|months the lists|For some time afterwards|took weeks/, time(1)],
  // A record that stops half-way has not lasted for a century.
  [/seventy-five years|whole (of the )?(21st )?century|(end|evening|night|winter|autumn|spring|summer) of the century|before the century was over|(for|with|to) the new century|century (ended|apart)/i, whole],
  [/ever since/, all(time(5), whole)], [/forgot|nobody remembered to renew it/, time(1)], [/before it ended in the kitchens|within two years on paper|did not open again|did not go back|more than a year|hit later and for longer|a year late\b/, time(2)],
  [/rain was measured for years/, time(10)], [/outwards twice in the first year|next spring/, time(2)], [/for one day a year/, time(3)], [/first full harvest was four years off/, time(5)], [/shelf of books/, time(5)], [/worked together on it for years|When the archives were opened|years later, and one/, time(4)],
  [/field by field|for hospitals|hospitals for longer|later a pension|bridges were rebuilt|needed years of/, time(3)], [/It was years before the fields/, time(6)],
  // Years gone by: what is done every autumn, or still, has been done for some time, and a child who was there is a child for some years.
  [/every autumn|still being visited/, after(5)], [/closer each year|streets had been named|no election that the government could lose|busy with politics/, after(3)], [/guns .* were still in their places|guns had been left where|had slept near|expected anything from petitions|no lawful way to change|prisons had been full|in the years after the epidemic/, after(2)],
  [/somebody is only an outline/, after(2, 8)], [/had been a child in \{then\}/, after(8)], [/as a baby, in \{then\}/, after(16)], [/had their first real crop/, after(5, 14)], [/Eleven families had come in by it over the years/, after(4)],
  // A war of so many years that there were people who had known nothing else.
  [/learned to read before it ended/, fought(8, 16)], [/born in its first year was called up|called up for it whose fathers|explained to their classes what it was about/, fought(18)], [/first volunteers had grandchildren/, fought(35)], [/no longer young when it ended/, fought(12, 30)],
  // How long a turn at home had lasted when it was undone, or on the last page: people had grown old under it, or children up.
  [/more than one generation of schoolbooks|had grown careful, or old|a holiday and a song/, after(12)], [/most people took it for granted|had stopped finding it remarkable|young in the good years/, after(10)], [/grown people in \{place\}|learned it as a date|for history lessons/, after(18)], [/The soldiers grew old|uniforms had gone, and the people in them had not/, after(20)],
  [/grandparents who had never voted|asked about it by their grandchildren|outlasted those|outlived the people|only ones who could tell|died in their beds|founders had died/, after(40)],
  // Nuclear arms: a state that has none fires none. And the smoke of a few weapons does not starve the world.
  [/^It had been meant as a warning, said/, deadly(0, 1e6)], [/Neither side had decided|The exchange lasted|The answer was answered|minutes to carry out|said to have kept the peace|the line around which every doctrine/, both],
  [/noon sky was|bread stopped meaning|Summer did not come that year|starved than burned|before the sky had cleared|the winter the rest|The poorest died first|never owned a missile|children were weighed|born in the dark year/, deadly(1e8)],
  // How much of the world a catastrophe left: a record can stop with billions alive.
  [/left almost nobody|hardly any of them lived|Nobody was left whose work|for nobody\.$|that they were the only ones|the lights go out by districts|wrote the date on the door, and lay down|and then there was nobody to work in them|only call signs|asks people to open the doors of stables|there were very few people|and then there was nothing|did not include its inhabitants|Most of those who lived through that year lived there|by then the cities had no water/, nobody],
  [/half of the|every second|the other half|one house in two|half the names|The living were many|still bread in most places/i, many], [/more houses stood empty/, deadly(1e9)],
  // How free a country was: a parliament that met as usual, a democracy to lose.
  [/The parliament of \{place\} met|lost its democracy|parliament met at three/, voted],
  [/^(Free elections ended|Voting stopped mattering|The opposition was shut out|The courts and the newspapers lost)/, feared],
  // A defeat that broke those who governed did not leave them in office.
  [/Its government stayed in office|and kept its government/, ({ broken }) => !broken],
  // Once Beijing governs the island it has no president, no parliament and no embassies.
  [formosan, ({ island }) => !island],
  // Two countries that do not touch have no border to dig in at. Their armies do not meet, and no shell of one falls in the fields of the other.
  [land, ({ far }) => !far],
  [/one could hear it at night|next door, had taken in/, ({ far }) => !far],
  // An epidemic at home.
  [/part of the police/, ({ share }) => (share ?? 0) >= 0.02], [/soldiers and judges included|offices with nobody/, ({ share }) => (share ?? 0) >= 0.01],
  // A famine: what people had to sell, who stood in the way of the food, and how long it lasted.
  [/Wedding jewellery|feeding centres|grass seed|Teachers were paid in flour|wells failed|through the camps|on the first day often died|the seed (had gone|wheat|groundnuts)/, poor], [/sold their animals|selling animals at once|seed that had been kept|camps grew up|look for work in the towns|leaves and roots|a day’s work no longer|two children lay in each bed|given a full plate/, poor],
  [/the men, the oxen and the seed/, poor],
  [/closed to flour|at the checkpoints|held up food on the roads|where the fighting allowed|had not been sown|armies were fed first|cut the farms off/, torn], [/No army stood|no war in the country|roads were open and quiet/, unhurt],
  [/first year people sold|through the first year on/, long], [/a year before most of it came/, long], [/newspapers were not allowed to use|word famine came from abroad/, shut],
  [/nobody dared to dig|hidden from soldiers|in the hands of|cut off for|was fired at|armed men|left the fields twice|driven away under guard|by order\.|paddies were burned|road from Maroua|in convoy, twice|road to Adré|stores had been emptied|peacekeepers’ camp/, unsafe], [/at home by order/, shut],
  // How free a country is: a parliament that lost some of its power is still a parliament.
  [/ceased to be a democracy|for show again|one party again|no longer be voted out|lost its free elections|were no longer free|Free elections ended|The opposition was shut out|gave up its powers|lost its powers|no longer a democracy|be asked again|consulted less|a ceremony|stopped using it|one list, and|stopped mattering|asked to applaud/, ({ free }) => (free ?? 0) <= 0.35],
  [/it could vote out|could be voted out|won free elections|vote a government out|had free elections|free elections from|was a free election|became a democracy|vote their rulers out|choose who governed|to lose an election|that anybody could lose|counting votes|could be lost by|lost an election and left|two lists to choose from|could choose, and did/, ({ free }) => (free ?? 1) >= 0.4],
  [/vote out again|in public again|once more to lose|back to counting|in them again|independent again|the old members/, ({ was }) => (was ?? 1) >= 0.35],
  // The world of that year.
  [/most of the delegates had retired|banners were in museums/, ({ year }) => year >= 2035], [/some forty centimetres/, ({ year }) => year >= 2040 && year <= 2060], [/before most of the people living/, ({ year }) => year >= 2060], [/for every ten people or so/, ({ people }) => people >= 7.5e9 && people <= 12e9], [/It had raised what the world produced/, ({ richer }) => richer === true],
]
/** What only somebody has who lives from a field or a herd. An account of a famine in a country of cities does without it. */
export const rustic = /\b(the seed|seed (?:bags|rice)|a cow|cattle|goats?|camels?|hoes?|herders?|herds)\b/i
const known = new Map<string, Need[]>()
/** Whether a sentence is true of what it would be said of. `text` still has its gaps. */
export function holds({ text, facts }: { text: string; facts: Facts }): boolean {
  if (facts.opening) return !(facts.island && formosan.test(text))
  let own = known.get(text)
  if (!own) { own = needs.flatMap(([about, need]) => (about.test(text) ? [need] : [])); known.set(text, own) }
  return own.every((need) => need(facts))
}
/** The patterns by which sentences are known to need something, for the tests. */
export const patterns = needs.map(([about]) => about)
