/**
 * What the method page says in words. Every number stands between two marks and is written by scripts/century/guide.ts from the files and the code of the engine, as in the guide.
 * tests/century-guide.test.ts fails on a number that is out of date, on one without marks, and on a sentence whose origin is no longer in the engine.
 */

export const origins = ['counted', 'published', 'judged'] as const
/** Where a number of the engine comes from: counted in the record, taken from published work, or judged by Claude or by hand. */
export type Origin = (typeof origins)[number]
export const originName: Record<Origin, string> = { counted: 'counted in the record', published: 'taken from published work', judged: 'judged' }

/** The twelve blocks of a year, in the order of src/model/century/engine.ts. */
export const steps: { name: string; does: string; from: Origin[] }[] = [
  { name: 'Technology', does: 'comes closer, faster once AI does the thinking', from: ['judged'] },
  { name: 'World economy', does: 'one shock shared by every country', from: ['counted', 'published', 'judged'] },
  { name: 'Scarce goods', does: 'a seller at war raises the price for all', from: ['counted', 'published', 'judged'] },
  { name: 'Disasters', does: 'quakes, floods, epidemics, each with its chance', from: ['published', 'judged'] },
  { name: 'Every country’s state', does: 'income, democracy, age, neighbours, past', from: ['counted'] },
  { name: 'Conflicts inside', does: 'the record says how often, the country files where', from: ['counted', 'published', 'judged'] },
  { name: 'States at war', does: 'borders, old enemies, pacts, the bomb', from: ['counted', 'published', 'judged'] },
  { name: 'Coups and votes', does: 'and the slow drift of democracy', from: ['counted', 'published', 'judged'] },
  { name: 'What groups do', does: 'they strike, talk or arm', from: ['judged'] },
  { name: 'AI out of control', does: 'escape, or a country taken over', from: ['published', 'judged'] },
  { name: 'Lives', does: 'income, health, births, migration, warming', from: ['counted', 'published', 'judged'] },
  { name: 'Stories and dates', does: 'told if their conditions hold', from: ['published', 'judged'] },
]

export type Line = { head: string; text: string; link?: { name: string; url: string } }
/** The text without the marks of its numbers. */
const unmarked = (lines: Line[]): Line[] => lines.map((line) => ({ ...line, text: line.text.replace(/<!--.*?-->/g, '') }))
/** Judgments that move the result. */
export const assumed: Line[] = unmarked([
  { head: 'AI by the end of 2027', text: 'that can do most office work is assumed in every future. It is no finding: the forecasters asked in 2026 put it later. How fast it then spreads is drawn: it has taken half of the work it will ever take after <!--=code.agiSpread.1:y-->3<!--/--> to <!--=code.agiSpread.2:y-->20<!--/--> years in eight futures of ten. What it brings to growth and what it endangers follow the voices for the fastest progress they were asked about. The same futures were also run with the year of AI drawn from the forecasters.', link: { name: 'The rules', url: 'https://github.com/charles-azam/doomanalysis/blob/main/research/century/agi.md' } },
  { head: 'How societies answer', text: 'to warming and to each other’s crises cannot be measured. So the same futures are run under each assumption, and none is said to be right. A degree costs <!--=code.harms.1:y-->2.9<!--/-->% of output where they adapt, <!--=code.harms.4:y-->16<!--/-->% where they adapt badly and <!--=code.harms.7:y-->25<!--/-->% where crises set each other off. The first two are the ends of what economists find, the last is beyond them.', link: { name: 'Nath, Ramey and Klenow', url: 'https://www.nber.org/papers/w32761' } },
  { head: 'Crises that feed each other', text: 'follow the record: after a new conflict a coup is likelier, and what a conflict or a coup costs is lost for good. The settings were chosen until futures showed what the record shows, so these tests say that the engine can do it, not that it foresees it. Whether crises spread across the world is assumed.' },
  { head: 'Catching up', text: 'stops and starts. On record poor countries gained on rich ones for a generation, and neither before nor since. In the first years they do not.' },
  { head: 'Debt', text: 'above <!--=code.debt.1:y-->75<!--/-->% of output makes a sharp fall likelier, as it has on record, and less so in rich countries. That one failure brings others is judged.' },
  { head: 'Russia and its neighbours in NATO', text: 'are given a higher chance to fight than the country files give, on the warnings of several services. It fades.' },
  { head: 'The industry of Europe', text: 'loses growth to dear energy and to Chinese exports for about two decades. How much, nobody has measured.', link: { name: 'German Marshall Fund', url: 'https://www.gmfus.org/news/europe-braces-china-shock-20' } },
  { head: 'Lost living conditions', text: 'count the people pushed back into poverty for years on end, and those in a heat that people have rarely lived in, where their country is too poor to shelter them. Both lines are judged.' },
  { head: 'Clean power', text: 'speeds up around <!--=code.clean.3:y-->2043<!--/-->, give or take <!--=code.clean.4:w-->six<!--/--> years, <!--=code.clean.5:w-->eight<!--/--> years earlier in China. Its size was chosen so that the middle future lands near the IEA’s stated policies, and the clean share of power rises at a pace between the IEA’s two scenarios, drawn once for each century, with the spread by which the same rule missed the past. So neither the warming nor the carbon shown here is an independent forecast. One account of energy gives energy, oil and carbon, so that they cannot contradict each other.' },
  { head: 'Long-run growth', text: 'is set by hand. That each source weighs the same is judged. None of them foresees such AI, so what it adds comes on top. Until <!--=code.lead.1:y-->2031<!--/--> income follows the International Monetary Fund’s forecast. No start in the past can test any of this.' },
  { head: 'Births', text: 'settle, where they are already low, near <!--=settle.middle-->1.35<!--/--> a woman. The level is read off the record of the decades before the start. Each century draws its own around it, and each country strays from that. Each year’s change is averaged with that of the countries that stood where it stands. It decides much of the population of 2100.' },
  { head: 'A nuclear power’s promise', text: 'to defend a country leaves <!--=code.bomb.1:%-->50%<!--/--> of the chance that its clash with another nuclear power becomes a war. The record shows no such effect.' },
  { head: 'The United States', text: 'joins a war over Taiwan in <!--=code.allies.0:%-->40%<!--/--> of cases. Its law promises Taiwan arms, and does not say whether it would fight.', link: { name: 'Taiwan Relations Act', url: 'https://en.wikipedia.org/wiki/Taiwan_Relations_Act' } },
  { head: 'Nuclear use', text: 'has a yearly chance for the whole world, from the <!--=count.readings-->five<!--/--> readings and the <!--=count.panels.nuclear-->two<!--/--> panels that were asked. Two published answers say which quarrels carry it: Russia and NATO most of all. A part lies in the war in Ukraine while it lasts. After the middle of the century the chance falls as the panels say it does. Some uses come out of a clash or a war, by weights set by hand, the others out of a crisis that kills nobody or a false alarm.' },
  { head: 'A war between China and the United States', text: 'breaks everybody’s trade. The loss of its first year, country by country, is a published estimate. For any other war it is set by the smaller of the two economies.', link: { name: 'Bloomberg Economics', url: 'https://www.insurancejournal.com/news/international/2026/02/12/857770.htm' } },
  { head: 'The richest countries', text: 'fall back towards the others, as sellers of oil did. The record shows no such pull on the rich countries that sold none.' },
  { head: 'Elections', text: 'start from who governs and how large each party is today. No poll, candidate or programme is read.' },
  { head: 'A survey of who feels safe', text: 'counts for less where people cannot speak freely; the number of murders says the rest. Battle deaths lower the share, at home or in a war with another state.' },
  { head: 'Immigration', text: 'does not forecast civil conflict in the record. Sudden arrivals from countries at war may, and count for little here. Those who arrive lower output a person for some years and add a little to homicides, by whether they come from a war, a poor country or a rich one. No effect on homicides is in the range that a century draws from.' },
  { head: 'Whose view of AI is right', text: 'is drawn for each century: <!--=voices.readings-->51%<!--/--> follow one of <!--=count.readings-->five<!--/--> readings by Claude, <!--=voices.panels-->49%<!--/--> one of <!--=count.panels-->five<!--/--> panels of forecasters. That each of these voices weighs the same is judged. They say what AI adds to growth and how dangerous it is, and no longer when it comes. The readings come from one model and much the same sources, and agree more than independent people would. The panels expect less growth from AI. What a panel was not asked takes the middle of the readings: Taiwan for all of them, the bomb for <!--=count.panels.silent-->three<!--/-->.' },
  { head: 'The country files', text: 'shift where conflicts, coups and lost democracies fall, not how many the world has. They also add up to <!--=files.growth.most-->0.45<!--/--> points a year to the growth of a country, or take up to <!--=files.growth.least-->0.35<!--/--> away.' },
])
/** What the engine does not hold. The page adds those that are read off the start. */
export const missing: Line[] = unmarked([
  { head: 'Armed groups fighting each other, and violence against civilians', text: 'are not modelled as such.' },
  { head: 'Far allies', text: 'never join a war, unless they are a great power that reaches the whole world. The members of a pact that lie beside the enemy and quarrel with it come, all or none. A side <!--=code.giant.1-->5<!--/--> times as strong as its enemy calls nobody.' },
  { head: 'Causes that move together', text: 'are still few. Dear grain starts no conflict here, as on the record. Lost nature and dry wells cost income here, and start no fight by themselves.' },
  { head: 'Extreme heat', text: 'is told by the average of a year. A heat wave on the plains of India is missed.' },
  { head: 'Metals', text: 'other than those sold as goods here are missing. Mines may give far less copper than the world will ask for. Nobody has published what that costs in lives, or by how much it slows clean power.' },
  { head: 'Drugs that stop working against germs', text: 'add no deaths of their own. Most of the rise that is published comes from people growing old, which is counted.' },
  { head: 'Tipping points of the climate', text: 'have no agreed chance before the end of this century. The extra harm of a hotter world stands for them, and is judged.' },
  { head: 'Sellers of oil', text: 'lose their exports as the world burns less, and nothing of what that money paid for at home. Foreign workers go on coming to the Gulf all the same.' },
  { head: 'Inequality', text: 'inside each country stays as it is today.' },
  { head: 'People shut out of power', text: 'stay as many as when they were last counted, even after a coup or a change of rulers.' },
  { head: 'Trade and finance', text: 'are missing, beyond what states owe, the prices of <!--=count.goods-->nine<!--/--> goods, one shock shared by the world, and the trade that a war breaks.' },
  { head: 'Rivers, rain and cities', text: 'are not modelled. The harvest is one number for the whole world: a local drought alone makes no famine.' },
  { head: 'Net zero', text: 'is reached by <!--=goals.net-->6%<!--/--> of futures, those where land and machines come to take up much carbon. Clean power stops at <!--=clean.most-->98%<!--/--> of all power, and the fuel that cars, heating and factories burn themselves gives way slowly.' },
  { head: 'Borders', text: 'stay those of today. No state is born or disappears. Taiwan alone can come under Beijing.' },
  { head: 'Policies', text: 'cannot be tried. The engine does not say what a carbon tax or a treaty would change.' },
])

/** Taken from research/century/earlier-work.md, where every link was opened. */
export const earlier: { name: string; url: string; did: string; here: string }[] = [
  { name: 'International Futures, Pardee Institute', url: 'https://korbel.du.edu/wp-content/uploads/2026/06/BHughes2015_InternationalFutures_Futures_0-1.pdf', did: 'People, economy, energy, health and government of 186 countries to 2100, with a chance of internal war for each', here: 'The closest work, and deeper in every account. We saw no dated war drawn in it' },
  { name: 'Hegre and others, 2013', url: 'https://www.prio.org/publications/5152', did: 'Fits how conflicts start, grow and end, then simulates every country to 2050', here: 'The ancestor of the conflict part. Here war also acts on income and people' },
  { name: 'Hegre and others, 2016', url: 'https://iopscience.iop.org/article/10.1088/1748-9326/11/5/054002', did: 'The same to 2100, along five paths of income and schooling', here: 'Adds coups, wars between states and named sides' },
  { name: 'ViEWS', url: 'https://viewsforecasting.org/', did: 'A new forecast of armed conflict every month, up to three years ahead', here: 'Use ViEWS for the next three years. It is scored on the real future; this is not' },
  { name: 'Rennert and others, 2022', url: 'https://www.nature.com/articles/s41586-022-05224-9', did: '10,000 draws of population and income for 184 countries to 2300', here: 'The same idea of many drawn futures, with events added' },
  { name: 'Klein and others, 2024; Buffalo, Pearson and Klein, 2026', url: 'https://arxiv.org/abs/2603.11084', did: 'Tie each random draw to its event, so that two runs differ only by the change under study', here: 'The same device, on countries. It is what lets a reader take an event out' },
  { name: 'H. G. Wells, 1933', url: 'https://en.wikipedia.org/wiki/The_Shape_of_Things_to_Come', did: 'A history of the future up to 2106', here: 'One author, one future. Here each future has its own history' },
]
export const perhapsNew = [
  'one run of a simulation of real countries told as a history of this century, with notes that lead to its causes and to today’s sources',
  'a reader who can take one event out of such a century and read it again without it',
  'civil wars, coups and wars between states drawn in a single run that also keeps the accounts of people, energy, carbon and income',
]

/** Taken from research/century/data.md, where each licence was read. */
export const data: { name: string; url: string; used: string; terms: string }[] = [
  { name: 'UCDP: armed conflicts, battle deaths, endings', url: 'https://ucdp.uu.se/downloads/', used: 'Fighting inside countries and between states', terms: 'CC BY 4.0' },
  { name: 'Powell and Thyne: coups', url: 'https://jonathanmpowell.com/coups/', used: 'Coups', terms: 'None stated; asks for a citation' },
  { name: 'ILOSTAT, jobs by occupation', url: 'https://ilostat.ilo.org/', used: 'Office jobs and people in work', terms: 'CC BY 4.0' },
  { name: 'V-Dem 16, through Our World in Data', url: 'https://www.v-dem.net/data/the-v-dem-dataset/', used: 'Democracy, the rule of law and civil liberties', terms: 'CC BY-SA 4.0' },
  { name: 'Ethnic Power Relations 2021', url: 'https://icr.ethz.ch/data/epr/core/', used: 'People shut out of power', terms: 'CC BY-NC-SA 4.0, no commercial use' },
  { name: 'Correlates of War: alliances and list of states', url: 'https://correlatesofwar.org/data-sets/', used: 'The weight of defence pacts, the years of each state', terms: 'No commercial use, not to be passed on. Only the fitted weight is kept' },
  { name: 'Wikipedia: list of military alliances', url: 'https://en.wikipedia.org/wiki/List_of_military_alliances', used: 'The defence pacts of today', terms: 'CC BY-SA 4.0' },
  { name: 'United Nations: World Population Prospects 2024', url: 'https://population.un.org/wpp/', used: 'People by age, births, deaths, migration', terms: 'CC BY 3.0 IGO' },
  { name: 'World Bank: indicators, poverty and inequality', url: 'https://data.worldbank.org/', used: 'Income, poverty, inequality, homicides, air', terms: 'CC BY 4.0' },
  { name: 'International Monetary Fund: World Economic Outlook', url: 'https://www.imf.org/external/datamapper/', used: 'Growth expected to 2031; income in South Sudan, Eritrea, Taiwan, Venezuela and Yemen; debt', terms: 'Free with credit; commercial use on request' },
  { name: 'Maddison Project 2023', url: 'https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023', used: 'Income before the World Bank’s series', terms: 'CC BY 4.0' },
  { name: 'Global Carbon Budget, through Our World in Data', url: 'https://globalcarbonbudget.org/', used: 'Carbon dioxide', terms: 'None shown' },
  { name: 'Ember, through Our World in Data', url: 'https://ember-energy.org/creative-commons/', used: 'Electricity', terms: 'CC BY 4.0' },
  { name: 'ERA5, Copernicus', url: 'https://doi.org/10.24381/cds.f17050d7', used: 'Temperature of each country, four of them through the World Bank. Contains modified Copernicus Climate Change Service information (2026)', terms: 'CC BY' },
  { name: 'United Nations: survey on safety (SDG 16.1.4)', url: 'https://unstats.un.org/SDGAPI/v1/sdg/Indicator/Data?indicator=16.1.4&pageSize=3000', used: 'Feeling safe at night', terms: 'Unclear' },
  { name: 'BACI, CEPII', url: 'https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37', used: 'Who sells and buys the nine goods', terms: 'Etalab 2.0' },
  { name: 'Federation of American Scientists', url: 'https://fas.org/initiative/status-world-nuclear-forces/', used: 'Nuclear warheads of each country, 2026', terms: 'Not checked; nine figures are cited' },
  { name: 'Natural Earth', url: 'https://www.naturalearthdata.com/', used: 'Which countries touch or lie near', terms: 'Public domain' },
  { name: 'GHS-POP R2023A, European Commission', url: 'https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE', used: 'Where the people of a country live, for the heat and the sea they meet', terms: 'CC BY 4.0' },
  { name: 'CRU TS 4.10, University of East Anglia', url: 'https://crudata.uea.ac.uk/cru/data/hrg/', used: 'The yearly temperature where people live', terms: 'ODbL 1.0' },
  { name: 'ETOPO 2022, NOAA', url: 'https://www.ncei.noaa.gov/products/etopo-global-relief-model', used: 'Ground under five metres', terms: 'Public domain' },
  { name: 'AQUASTAT, FAO', url: 'https://data.apps.fao.org/aquastat/', used: 'Water that farms use and land under irrigation, in ten countries', terms: 'Not checked; the figures of ten countries are cited' },
]
