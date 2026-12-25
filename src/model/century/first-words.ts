/**
 * The ordinary words with which a sentence of the country files, or of the world file, begins. When a date or a place is put in front of such a sentence its first word
 * loses its capital, and a word that is not in this list is taken for a name and keeps it. The list holds every first word that stands uncapitalised elsewhere in those files.
 */
export const ordinary: ReadonlySet<string> = new Set(`
  a above according activists adult after agents air aircraft algae all allowances along ambushes among an anonymous another anti-drug antifascist any anyone
  arbitrators archaeologists armed armour armoured army around arsenic article as asked assemblies asylum at attacks auditors automatic bailiffs balloons ballot bands
  barges barrels barricades barriers bathers batteries beating because beds before between bicycles biologists births bishops blue boats bobsleighs border botanists both
  brain bread brigade broadcasters builders building bulldozers bus buses buyers by cable cables cadres cameras camp campaign camps candidates candles car cargo cars cases
  cash cashew cattle cedar cells cement cemevis census cereals certain cervical chancellors changes cheese chief chiefs children churches citizens civilians clean cleaners
  clerics clerks clinics clouded clove coal coastguards cocaine cocoa coffee colectivos commanders communal companies company compensation conch concrete congregations
  consent container contractors’ convoys copper corals counting court courts creditors crews crowds crude cruise custom customs cuts data daughters dead deaths debates
  decree delegates deminers dengue descendants detainees detectives diesel diggers dismissed dissidents district districts divers divorce dockers doctors dollars domestic
  dredgers dredges drilling drinking driverless drivers drones drought droughts during dust dynamite each earlier early editors eight eighteen elders elected elections
  electric electricity elephants eleven embankments emergency employers endorsing engineers every everybody everyone examinations excavations excavators executions exiles
  exit explosions explosives exports families famine fares farm farmers fast federal fees fewer fifteen fighters fighting fire fires firms first fish fisheries fishermen
  fishing five flares flood floods flour flowers food foot-and-mouth football for foreign foreigners forest foresters former formula forty forty-eight forty-one founding
  four free freight from fuel fusion gangs garage gardaí gardeners gas gates gatherings gendarmes girls giving glaciers glaciologists gold goods government governments
  governors governor’s grain grass great growers guards gunmen guns hackers half halloumi hardly helicopters hepatitis herders herds high-speed highland hired hooded
  hospitals hostels hotels hours households housing hundreds hunters hunting hurricane ice idle illegal illness imams implanted imported in inspectors insult insulting
  intelligence investigators iron irrigation island islanders it jade jeepneys jihadist job-seekers journalists judges justices kava killings kwacha labour labourers land
  lasers late lava law lawyers lay leases less lessons letters line linguists lions live-in local logs long looters lorries lorry low lynx machine-tool machines malaria
  many marchers marches marines market marriage martial masked masons measles meat mediators meltwater members men mercury metro midnight midsummer militant military
  militiamen militias milk minerals miners ministers ministries missiles mixed money monks more mosquitoes most motorcycle motorcycles motorcyclists mountain much municipal
  murders mutineers nationalist nationalists near neighbours neither neo-fascist networks new newcomers newspapers night nine nineteen ninety-nine no noble nobody nobody’s
  northern notables nothing notice notices nurses nursing observers of off offer officers officials oil old on once one onion only opponents opposite opposition orders ore
  organs outdoor outside over owners ox paratroopers parcel parents parliament part particles parties partnerships party passenger passengers pastors patients patrols pay
  pensions people perfume permanent permits petitions petrol phone-in pickers pickets pig pilgrims piped police policemen political port porters ports posts potash pots
  power preachers presidential presidents primary prime prisoners private promotions property prosecutors protesters protests provinces provincial public pupils radio
  radios raiders rain rallies ranchers rangers rate rations rebel recruitment recruits regional registering registration relatives relief rent renters rents residence
  residents results returning revenue rice riflemen rifles riot riots rival river robbers rock rockets rosewood royalties saboteurs salaries salmon salt same-sex sanctions
  sand sardinella satellite satellites sawn scheduled school school-leavers schoolchildren schools science scientists seats seawater secondary secularists senior sentries
  seat separatists sermons severe sesame settlement seven seventy-nine several shells ships shooting shootings shops short shots sickle-cell signal signatures since single six sixteen
  sixty skiing slogans small smallholders smoke smugglers snow so solar soldiers some somebody someone southern special sperm sponsorship springs squads standpipes state
  stewards stone stores storm storms strangers stray strikers strikes striking students sultan supermarkets supporters surgeons surveyors suspects swimmers synagogues
  tankers tanks taro taxes taxi taxis teachers teaching telescopes temporary ten tenants tens tents that the their there they thirteen thirty thirty-one those thousands
  three through tigers timber to too top tractors traders trains trapping travellers trawlers trees tribal tribesmen tribute troops trophy twelve twenty twenty-four twice
  two two-layer under unemployed unions unpaid until upper vaccines vanilla veterans victims vigilantes village villagers villages visitors visits volunteers voters votes
  voting wages walkers wardens warm wartime waste watchmen water weapons what wheat when wherever whoever whole widows wild wind winter with without wolves women work
  workers wounded yearly young youth youths yurts
`.trim().split(/\s+/))

const past = /\b(\p{L}+ed|was|were|had|went|came|took|made|gave|got|began|left|lost|held|kept|told|said|sent|stood|found|put|cut|set|fell|rose|grew|ran|won|led|met|read|sat|spoke|broke|drove|wrote|brought|bought|sold|built|fought|paid|laid|did|became|drew|flew|knew|threw|shut|hit|sang|rang|sank|swam|spent|slept|stopped|could|would|taught|caught|thought|heard|let|shot|struck|bore|wore|tore|chose|froze|rode|swore|woke|stole|dug|hung|spread|split|cost|quit|lay|lit|felt|lent|meant|dealt|shook|blew|hid|ate|drank|saw|stuck|swept|sought|crept|forgot|forbade|bound|wound|ground|beat|bent|fed|fled|sped|bled|slid|strode|withdrew|overthrew|undid|undertook|arose|shone|clung|flung|swung|stung|wept|knelt|spat|spun|shrank|overtook|redrew|rewrote|broadcast|upheld|cast|outlived|outbid|withstood|foresaw|foretold)\b/iu
const participle = String.raw`(\p{L}+ed|\p{L}+en|\p{L}+wn|held|read|sent|set|put|cut|kept|built|struck|heard|paid|lit|sold|told|given|meant|run|taught|made|won|lost|found|left|led|met|gone|done|come|become|begun|sung|sewn|hit|shut|let|cost|stood|sat|said|bought|brought|caught|fought|thought|laid|spent|grown)`
const passive = new RegExp(String.raw`\b(is|are|be|being)( \p{L}+ly| also| still| now| all| not)? ${participle}\b`, 'giu')
const before = new RegExp(String.raw`\bhad( \p{L}+ly| also| still| once| long| just| already| not| never| always| all| now and then)?( been| ${participle})+( by| for)?\b`, 'giu')
/** Whether a sentence says how things stand (`now`), or how they had been (`before`), and not what happened. The date of the event belongs to the sentence after it. */
export function background(sentence: string): 'now' | 'before' | null {
  const active = sentence.replace(passive, 'is')
  if (!past.test(active)) return 'now'
  if (/\bhad\b/.test(active) && !past.test(active.replace(before, ''))) return 'before'
  // A present tense that is not inside a clause of its own, with nothing told after it.
  const now = /(?<!\b(?:that|which|who|whose|where|when|what|as|to)\b[^,]{0,40})\b(is|are|has|have|may|can|must|does|do|cannot)\b/.exec(active), then = past.exec(active)
  return now !== null && then !== null && now.index < then.index && !/, (and|so|but) /.test(active) ? 'now' : null
}
