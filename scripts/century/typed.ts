import { readFileSync } from 'node:fs'

/**
 * Every number typed in the engine that carries meaning, with what it does. The guide says each once: where it uses it, by a mark such as `code.boost.1`, or else in its section 16.
 * A row that shows only some of its numbers leaves the others to the text. `told` marks a row that the text says in full, in words or in a table; the other rows said in full are found by their marks.
 * `code` holds pieces of the source: `#` stands for a number, `…` for anything on the same line. `{0}` in `does` is the number at the first `#`.
 * So the guide says what the code says, and a piece that is no longer in the source stops the check.
 */
type Source = 'hosts' | 'engine' | 'cast' | 'incomes' | 'climate' | 'energy' | 'tune'
type Row = { id?: string; told?: true; does: string; code: string[]; in?: Source }
const sources: Record<Source, string> = { hosts: 'src/model/century/hosts.ts', engine: 'src/model/century/engine.ts', cast: 'src/model/century/cast.ts', incomes: 'src/model/century/incomes.ts', climate: 'src/model/century/climate.ts', energy: 'src/model/century/energy.ts', tune: 'scripts/century/tune.ts' }

export const typed: { subject: string; rows: Row[] }[] = [
  { subject: 'The start', rows: [
    { id: 'warheads', told: true, does: 'Warheads each nuclear state could use in 2026 (Federation of American Scientists): Russia {0}, United States {1}, China {2}, France {3}, United Kingdom {4}, India {5}, Pakistan {6}, Israel {7}, North Korea {8}', code: ['{ RUS: #, USA: #, CHN: #, FRA: #, GBR: #, IND: #, PAK: #, ISR: #, PRK: # }'] },
    { id: 'homicides', does: 'Homicides count as {2} per 100,000 at least, and as {3} where none are counted', code: ['clamp(# - # * Math.log(Math.max(#, entry.homicide ?? #)), #, #)'] },
    { does: 'The fear of fighting is taken out of a survey made during it, up to a share of {0} who feel safe', code: ['Math.min(#, entry.feelSafe / fear)'] },
    { does: 'Where nothing is measured: a yearly average of {0} °C, 1 tonne of carbon dioxide a person, {1:%} clean power, a debt of {2}% of output, growth of {3:%} a year, a usual jump of {4:%}', code: ['setup.goods.temperature[entry.borders[0]] ?? #', 'entry.co2 ?? 1', 'entry.cleanPower ?? #', 'entry.debt ?? #', 'entry.change ?? #', 'setup.rates.growth.spread[entry.iso3] ?? #'] },
    { does: 'A country’s usual jump in growth is held between {0:%} and {1:%}, its place in the record of battle deaths between {2} and {3}, its own pace within {4} spreads', code: ['?? 0.04, #, #)', 'value: dead }), #, #)', 'clamp(part.trend[entry.iso3] ?? 0, -# * part.spread, 2.5 * part.spread)'] },
    { does: 'Child deaths count as {0} per 1,000 at least, the starting pace of growth as ±{1:%} a year at most', code: ['child: Math.log(Math.max(#, entry.child))', 'clamp(entry.change ?? 0.02, -0.1, #)'] },
    { does: 'A number drawn from a published range stays between {0} of its middle and {1} times its high end', code: ['Math.min(range.low, range.value * #), range.high * #)'] },
    { does: 'The Gini index is {0} where none is known, and held between {1} and {2}. Before 1981 households have {3:%} of output', code: ['clamp((entry.gini ?? #) / 100, #, #)', 'entry.gdp * #'], in: 'incomes' },
    { does: 'Between two states a rung of {0} in a country file is a small conflict in 2026, one of 5 a war', code: ['Number(now.trend < 0) === # ? 1 : 0', 'worst.rung >= 5 ? 2 : worst && worst.rung === 4 ? 1 : 0', '>= 5 ? 2 : now.rung - Number(now.trend < 0) === 4 ? 1 : 0'] },
    { does: 'UCDP counts a war from {0} deaths in battle in a year and a conflict from {1}', code: ['dead >= # ? 2', 'dead >= # ? 1 : 0', '(dead * 12) / 11'] },
    { does: 'Growth in 2026 has {0} of the world’s usual surprise and {1} of a country’s', code: ["draws.normal('world growth', 0, year) * (year === known ? # : 1)", '(regions.get(c.region) ?? 0)) * (year === known ? # : 1)'], id: 'first' },
  ] },
  { subject: 'Harvests and famine', rows: [
    { id: 'famineRich', does: 'Above ${0} a person, the income of Nigeria in 2016, the richest on record where a famine began, its chance falls with the eighth power of income. Under {1} people it falls with the square of the people. A famine costs {2} times the share of the people it kills in a year from that year’s growth', code: ['Math.min(1, (# / c.gdp) ** 8) * Math.min(1, (c.pop / #) ** 2)', '(# * c.hunger.yearly) / c.pop'] },
    { id: 'harvest', does: 'The draw of the harvest is divided by its own spread, {1}', code: ["draws.tails('harvest', 0, year, #) * harvest.spread / #", 'const harvest = {\n    spread: number(\'harvest-spread\', #) / 100', 'told: #, famine'] },
    { id: 'famineYears', does: 'A famine lasts {0} years at most, and none begins within two years of the last', code: ['const lasts = Math.min(#,'] },
    { id: 'famineSize', does: 'A famine kills {3:%} of a people in a year at most. A draw under its least toll is mirrored above it', code: ['least = Math.min(#, c.pop * #)', 'least ** 2 / toll : toll, c.pop * #)', 'Math.min(c.pop * #, c.hunger.yearly)'] },
  ] },
  { subject: 'Eras', rows: [
    { id: 'era', does: 'A year’s step of {0} in the slow walks of fighting, wars, coups and fights between states, before the stretch', code: ['const step = tuned.widen[name] * #'] },
    { does: 'The walk of fighting counts for {0} in how often a conflict becomes a war, that of wars for {1} in how a war lasts', code: ['tuned.lean.rise + # * era.fighting + era.war', 'Math.exp(-# * era.war)'] },
  ] },
  { subject: 'AI and technology', rows: [
    { id: 'spreads', told: true, does: 'Spread around the reading’s middle: {0} for the year of remote work, {1} for the billionth robot, {2} for the growth added, each as e^(spread · z). The robots come {3} year after remote work at least', code: ["Math.exp(# * draws.normal('ai year', 0, 0))", "Math.exp(# * draws.normal('robot year', 0, 0))", "Math.exp(# * draws.normal('ai boost', 0, 0))", 'Math.max(remote + #,'] },
    { id: 'curves', does: 'AI takes over remote work along an S-curve {0} years wide, robots along one of {1}', code: ['logistic((year - remote - lag) / #)', 'logistic((year - robotYear) / #)'] },
    { id: 'boost', does: 'Growth from AI starts {0} years before remote work', code: ['const since = year - remote - lag + #', 'Math.exp(-(since - peak) / #)'] },
    { id: 'aiPoor', does: 'The poorest countries gain between {0:%} of what AI adds in rich ones and all of it, any share between as likely as another in each century', code: ['const reaches = # + 0.55 * draws'] },
    { id: 'gains', does: 'From ${0} a person on a country gains as much from AI as the rich, at ${1} and under as little as the poorest', code: ['clamp(Math.log(# / c.gdp) / Math.log(40_000 / #), 0, 1)'] },
    { id: 'lag', does: 'Years behind the United States, but for China: {0} − {1} · (ln income − {2})', code: ["c.iso3 === 'CHN' ? 1 : clamp(# - # * (Math.log(c.gdp) - #), #, #)"] },
    { id: 'speed', does: 'AI at full strength adds {0} times today’s pace to the thinking part of a technology’s road', code: ['const speed = 1 + # * aiLevel(year, 1)'] },
    { id: 'turmoil', does: 'Technology slows when the world grows by less than {1:%} a year, by {0} · {2} times the shortfall', code: ['clamp(1 - # * Math.max(0, # - shared) * #, #, 1)'] },
    { id: 'road', told: true, does: 'No technology comes before 1/{0} of the road to its early year, none before {1:y}', code: ['(technology.years.p10 - 2026) / #', 'year < #) continue'] },
    { id: 'spreading', does: 'A technology spreads along an S-curve {1} years wide ({2} makes the years add up to one)', code: ['const spreading = logistic((year - since - #) / #) * (1 - logistic((year - since - 7) / 2.5)) * #', '(technology.effects.growth ?? 0) * logistic((year - since - 7) / 2.5) * Number(year - since < #)'] },
    { id: 'wealth', does: 'What a technology adds to life expectancy counts for {0} + {1} · ln(income / $8,100), {2} at least, 1 at most', code: ['clamp(# + # * x.income, #, 1)'] },
    { id: 'escape', does: 'An escape or a takeover can come from {0} years before remote work. Its chance is spread over the years left, {1} at least', code: ['year > remote - #)', 'Math.max(#, 2100 - remote + 2)', "terminal ? # : Math.min(#, (judged.lossOfControl.least ?? #) * Math.pow(draws.uniform('escape size', 0, year), -1 / #))"] },
    { id: 'takeover', does: 'A takeover strikes a democracy scored over {0}, by the weight ({1} − score) · √people', code: ['c.libdem > #), (c) => (# - c.libdem) * Math.sqrt(c.pop)', 'target.libdem = #; target.reference = 0.12'] },
  ] },
  { subject: 'World economy', rows: [
    { id: 'longRun', does: 'The long-run draw has {0} of the published spread, and comes in over {1} years', code: ["((# * number('growth-long-run-spread', 1.1)) / 100) * draws.normal('long-run growth', 0, 0)", 'Math.min(1, (year - from) / #)', 'Math.min(1, (year - 1 - from) / #)'] },
    { id: 'memory', does: 'The share of people of working age counts up to {1:%}', code: ['best[0].year <= year - #', '(Math.min(c.work, #) - 0.6) * 10'] },
    { id: 'lid', does: 'No country rises above {0} times the middle income of the 25 richest: only sellers of oil and gas have', code: ['Math.log(# * frontier / c.gdp)'] },
    { id: 'slump', does: 'Broken trade or a shortage is named as the cause of a slump from {3:%} of output on', code: ['if (shared < -#)', 'change < -# && year - c.slumpYear > #', 'prices < -#', 'cut > #'] },
    { id: 'shocks', does: 'Of a country’s usual surprise, {0} goes to a shock shared by its region and {1} to its own', code: ["# * draws.normal('region growth', region, year)", "(# * draws.tails('growth', c.at, year, g.tails)"] },
    { does: 'What echoes into the next year is {0:p} points at most. Income a person changes by −{1:%} to +{2:%} a year', code: ['clamp(wobble, -#, 0.15)', 'clamp(whole, -#, #)'] },
    { id: 'tilt', does: 'The country file’s tilt on growth moves it by {0:p} points a year · ln(tilt), after the years of the Fund’s forecast', code: ['Math.log(c.cast?.tilt.growth ?? 1) * #'] },
    { id: 'peace', does: 'Where the Monetary Fund expects a country at civil war to grow by {0:p} points a year more than it did in the last three, peace is taken to be in the forecast, and a war that goes on is charged', code: ['(c.outlook ?? 0) > # + (c.past3[0]'] },
    { id: 'slide', told: true, does: 'What a published source adds to the growth of every country comes in after {0:y} over {1} years, and goes from its first level to its later one over the {3} years to {2:y}', code: ['clamp((year - #) / #, 0, 1) * (outlook.later + (outlook.growth - outlook.later) * clamp((# - year) / #, 0, 1))'] },
    { id: 'lead', told: true, does: 'The lead of the International Monetary Fund’s forecast over the rule is held to ±{0:p} points a year. After {1:y} the lead of its middle year goes on, and fades', code: ['- g.world.mean - usual - (peace ? 0 : fighting), -#, 0.06))', 'past = (year - #) / 10'] },
    { id: 'floor', does: 'No income falls under ${0}. Under ${1} each fall counts for less', code: ['const poorest = #, thin = #'] },
    { id: 'swing', does: 'A country’s slow part is multiplied by its yearly jump over {0:p} points, between {1} and {2}', code: ['clamp(c.yearly / #, #, #)'] },
    { id: 'middle', does: 'The middle income follows {0} of growth', code: ['c.mu += change * #', 'c.mu -= 0.92 * lost', 'c.mu -= 0.92 * over'] },
    { id: 'debt', does: 'Debt, in % of output: +{0} a year, −{1} for each point above {2}, +{3} for each 1 (100%) of income lost beyond {4:%}, between {5} and {6}. It only opens and closes stories', code: ['c.debt * (1 - change) + # - # * (c.debt - #) + # * Math.max(0, -change - #), #, #)'] },
    { id: 'shock', does: 'A shock lowers growth by up to {0:p} points', code: ['- # * c.shock - c.warLoss'] },
    { id: 'coupCost', does: 'An attempted coup, won or lost, costs {0:p} points of growth. On the panel a won one costs 2.1 (standard error 0.4) and a failed one 1.7 (0.4)', code: ['- # * Number(c.coupYear === year)'] },
    { id: 'above', does: 'Beyond the fitted rule, each step of e above the frontier costs {0:p} points of growth a year. Over ten years the oil sellers among the record’s richest lost 2.6 to 3.9, the others nothing', code: ['(g.above - #) * Math.max(0, gap)'] },
    { id: 'heaviest', does: 'What fighting takes from growth, lives and children is told for a country of 10 million people. It falls as their number grows, and is {0} times that at most in a small country. fit.py fits it with the same numbers', code: ['const heaviest = #'] },
    { id: 'oilEnds', does: 'The fall of oil moves the growth of a seller by {0:p} points a year at most', code: ['world[world.length - 2]?.oil ?? last.oil), -#, 0.08)', 'c.sold > 0 && (year > #'] },
  ] },
  { subject: 'Scarce goods', rows: [
    { id: 'sellers', does: 'Share of its exports a seller loses: {0} in a civil war, {1} with a war between states on its soil, {2} after the worst disaster, {3} in the year of a coup and the next, {4} at most', code: ['clamp(# * Number(place.civil === 2) + # * Number(place.interstate === 2 && place.home) + # * place.shock + (year - place.coupYear <= 1 ? # : 0), 0, #)'] },
    { does: 'What is usually missing follows the last years: {0} of the past, {1} of this one', code: ['usual * # + missing * #'] },
    { id: 'price', does: '{0} of a price rise is left a year later', code: ['1 + (good.price - 1) * #', '1 + (good.before - 1) * 0.55'] },
    { id: 'shut', told: true, does: 'A strait or an embargo can stop oil more than {0} years after the start: in {2:%} of years, in {1:%} of the years after a state on the Gulf has fought another. It takes {3:%}, {4:%}, {5:%}, {6:%} or {7:%} of the oil on sale, for one year', code: ["year > from + # && draws.uniform('strait shut', 0, year) < (quarrel.length > 0 ? # : #)", '? [#, #, #, #, #][Math.floor(5 * draws'] },
    { id: 'shortage', does: 'A seller is named under a shortage from {1:%} of supply on', code: ['jump > # && worst', 'lost > # &&'] },
    { does: 'A loss of oil or gas matters less as the world burns less oil, down to {0} of today’s effect', code: ['clamp(last.oil, #, 1)'] },
    { id: 'bill', does: 'After {1} years the bill for a good counts for {2} of itself. No good moves growth by more than {3:p} points in a year, and price moves under {4:%} count for nothing', code: ['Math.min(#, ((good.net[c.iso3] ?? 0) * 1e6) / (c.pop * c.gdp * setup.goods.dollars[c.iso3]))', '(year - from > # ? # : 1), -#, 0.08)', 'Math.abs(rose) < #'] },
  ] },
  { subject: 'Disasters and epidemics', rows: [
    { does: 'A disaster kills {0} times its high toll at most, and {1:%} of a people. Its damage takes {2:%} of output at most, and {3} times that share is the year’s shock. A shock keeps {4} of itself a year. What has no place strikes every country, by child deaths to the power {6}', code: ['hazard.deaths.high * #)', 'place.pop * #', 'Math.min(#, hazard.damage)', 'hazard.damage * #', 'c.shock *= #', 'c.killed += Math.min(c.pop * #, (c.pop * strewn * Math.exp(# * c.child))'] },
    { id: 'epidemics', does: 'The chance of a natural epidemic moves from today’s to the century’s draw over {0} years', code: ["hazard.kind === 'pandemic' ? 1 + (moreDisease - 1) * clamp((year - 2026) / #, 0, 1)"] },
    { id: 'made', does: 'The chance of a made epidemic goes on past its later value, to {1} of the rise', code: ['judged.engineeredPandemic.now) * clamp((year - 2026) / #, 0, #)', "Math.min(last.pop * #, # * Math.pow(draws.uniform('made size', 0, year), -1 / #))"] },
    { id: 'plague', does: 'The dead of an epidemic fall on countries by child deaths to the power {0}, {1:%} of a people at most', code: ['sum + c.pop * Math.exp(# * c.child), 0)', 'Math.min(#, (plague * Math.exp(0.25 * c.child)) / weight)'] },
    { id: 'plagueBack', does: 'What an epidemic took comes back by {0:p} points of growth a year at most', code: ['Math.min(regain, #)'] },
    { id: 'plagueCost', does: 'The shock of an epidemic is full at {5:%} of the world dead, and {6} at most', code: ['clamp(# + (plague / last.pop) * #, 0, #)', 'collapse(c, # * Math.max(0, died - #))', 'clamp(plague / last.pop / #, 0, #)', 'regain += # * (cost + hit)', 'const cost = clamp(0.015 + (plague / last.pop) * 6, 0, 0.12), hit = 0.05 *'] },
    { id: 'tender', does: 'Hunger kills a child under five {0} times as often as anyone else, as in Somalia from 2010 to 2012', code: ['const tender = #'] },
    { id: 'recorded', does: 'What the start year’s births and deaths were above the tables, {0:%} and {1:%} at most, keeps {2} of itself a year', code: ['/ 1000 / births), -#, 0.1)', '/ 1000 - small) / others), -#, 0.25)', 'c.bore *= #'] },
    { id: 'dip', does: 'Sudden deaths add {0} of the share killed to the year’s risk of dying, deaths in battle {1}', code: ['(# * clamp(c.killed - c.fallen, 0, c.pop) + # * c.fallen)'] },
  ] },
  { subject: 'Fighting inside', rows: [
    { id: 'strain', does: 'Warming counts for conflict from an average of {0} °C, in full {1} °C above that; in full up to {2:$} a person, and not at all at {3} times that', code: ['clamp((c.heat - #) / #, 0, 1)', 'clamp(1 - Math.log(c.gdp / #) / Math.log(#), 0, 1)'] },
    { id: 'refuge', does: 'Arrivals from wars count up to {0}% of the people, and {1} of them a year later', code: ['Math.log(1 + perArrivals) * Math.min(#, c.refuge)', 'c.refuge = # * c.refuge'] },
    { id: 'bend', does: 'Income counts a second time above {0:$} in the chance of a new conflict. The fit uses the same bend', code: ['Math.log(c.gdp / #)), size:'] },
    { id: 'heat', does: 'The chance of a start moves by e^({0} · (heat − rung) · min(1, {1} · share)), between {2} and {3}, and by 1 + {4} · shock, over the same for the mean shock of all countries', code: ['clamp(Math.exp(# * Math.max(-1,', 'Math.min(1, divide.share * #)', ')))), #, #) * (1 + # * c.shock)'] },
    { id: 'eager', does: 'The tilt counts to the power {0} in whether a conflict becomes a war', code: ['(c.cast?.tilt.civilWar ?? 1) ** #'] },
    { id: 'arms', does: 'A divide counts for {0} with an armed group on a side, {1} with only a criminal group or an army, {2} with neither. An armed group beside the army counts only against another armed group, a criminal group or a foreign force. A movement whose arms the file puts at {3} or more is an armed group', code: ["some((kind) => has(other, kind))))) ? # : divide.sides.some((side) => has(side, 'criminal group') || has(side, 'army')) ? # : #", "kind === 'movement' && arms >= #"], in: 'cast' },
    { id: 'level', does: 'A divide counts by its rung, from 0 to 5: {0}, {1}, {2}, {3}, {4}, {5}', code: ['const violence = [#, #, #, #, #, #]', 'violence[divide.rung] * Math.exp(# * (divide.heat - divide.rung))'] },
    { id: 'stake', does: 'Quarrels whose fighting the record counts elsewhere take their share of the chance with them. A country whose file names no armed group keeps {0} of it', code: ["includes('armed group') ? 1 : #"] },
    { id: 'middling', does: 'In whether a conflict becomes a war, last year’s battle deaths count as a logarithm less {0}, from {1} up', code: ['const middling = #', 'Math.max(#, c.fallen)) - middling :'] },
    { id: 'middlingWar', does: 'In whether a war cools or stops, last year’s battle deaths count as a logarithm less {0}, from {1} up', code: ['const middlingWar = #', 'Math.max(#, c.fallen)) - middlingWar'] },
    { id: 'armed', does: 'A side of a fight is an army, a foreign force, an armed or a criminal group, or a body with arms at {0} or more in the file', code: ['arms }) => arms >= #'], in: 'cast' },
    { id: 'ready', does: 'How ready a divide is to be a war, from rung 0 to 5: {0}, {1}, {2}, {3}, {4}, {5}', code: ['[#, #, #, #, #, #][divide.rung]\n}'] },
    { id: 'unarmed', does: 'An uprising lifts the score of democracy to {1} at most', code: ['size: clamp(c.libdem + #, 0.01, #), actors: main.rebel', 'c.noVote = year + #\n    c.seized = false\n    c.ruler = main.rebel'] },
    { id: 'returns', does: 'How a conflict ended moves the chance of the next for {0} years', code: ['const heeded = #'] },
    { id: 'rebelStrength', does: 'How strong the rebels are in the country file counts for half after {0} years. The rest is drawn from the rebels on record', code: ['Math.pow(0.5, (year - from) / #)'] },
    { id: 'ages', does: 'A fight’s age counts up to {0} years in how it falls quiet or stops, a war’s up to {1} in how it cools, the years a conflict has stayed small up to {2} in how it becomes a war. Of a country’s conflicts up to {3} count in how fighting falls quiet', code: ['Math.log(clamp(c.lasted, 1, #))', 'Math.log(clamp(c.warYears, 1, #))', 'Math.log(clamp(c.stayed, 1, #))', 'clamp(c.fronts, 1, #) - 1'] },
    { id: 'tenths', does: 'What development brings to one country is a share between none and all, drawn in tenths and spread evenly within each', code: ['(tenth - # + left / chance)', '+ left / chance) / #'] },
    { id: 'keeps', does: 'In {0} of won coups those who made them hold as many votes as rebels who win: since 1990 half have led to a new autocracy, and one in ten has only reshuffled the old one (Wright, Derpanopoulos, Frantz and Geddes)', code: ["draws.uniform('coup keeps', c.at, year) < #"] },
    { id: 'heated', does: 'A new conflict names the moves that heated its divide in the last {0} years', code: ['year - then <= # : type'] },
    { id: 'install', does: 'Rebels who win set the democracy score to {0} at most, take {1} of the votes and hold none for {2} years', code: ['Math.min(c.libdem, #)', 'share: # }, ...c.blocs', 'share: 0.2 * bloc.share', 'c.reference = c.libdem\n    c.noVote = year + #'] },
    { id: 'heats', does: 'Heat of a divide: {0} when a conflict starts, one more when it is a war at once; {1} plus the level when it grows or cools; {2} after it faded, {3} after an agreement or self-rule, {4} after any other ending. {5} at least when it joins fighting under way, {6} when it falls quiet before the rest', code: ['divide.heat = # + Number(war)', 'main.heat = # + c.civil', "how === 'low activity' ? # : how === 'agreement' || how === 'self-rule' ? # : #", 'Math.max(#, joins.heat)', 'quiet.heat = #'] },
    { id: 'stages', does: 'New conflicts keep three totals: of countries that never had one, of those in their first {0} years of peace, and of the others', code: ['c.calm <= # ? 1 : 2'] },
    { id: 'most', does: 'The chance of a conflict to grow or cool in a year is {1} at most', code: ['const mostStarts = #', '1 - Math.min(#, turn)'] },
    { id: 'fallen', does: 'Battle deaths in a year: {0:%} of a people at most in a war, {1:%} in a small conflict', code: ['c.pop * (c.civil === 2 ? # : #)'] },
  ] },
  { subject: 'Fighting between states', rows: [
    { id: 'five', does: 'Five states reach the whole world: the United States, Russia, China, the United Kingdom and France. Germany and Japan count with them as great powers in who attacks and how large a war is', code: ["new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA'])", "new Set([...reach, 'DEU', 'JPN'])"] },
    { id: 'rivals', does: 'A rivalry with an organisation that is gone multiplies the chance by {4} at most', code: ['Math.exp(# * (rival.rung - #)) * # ** rival.trend', '(rivals.get(id)?.[k] ?? #) / 2', 'moot(pair) ? Math.min(pair.tilt, #)'] },
    { id: 'bomb', does: 'A nuclear power’s promise leaves {1} of the chance that a clash with another nuclear power becomes a war', code: ['return armed ? # : lasting', 'lasting: guarded ? # : 1'] },
    { id: 'capital', told: true, does: 'A winner that is one of the five, with over {0} times the loser’s output, puts its own government in the capital {1} times in {2}. Another, with at least {5} of the loser’s output, does so {3} times in {4}, any other never. Nor does anyone against a side that has the bomb, that a nuclear power arms or protects, or that another state fights beside', code: ['strong && over > Math.log(#) ? # / #', 'over >= Math.log(0.5) ? # / #', 'over >= Math.log(#)'] },
    { id: 'ousts', does: 'A government put in by a victor holds no vote for {1} years', code: ['(victor.libdem - loser.libdem) / #, 0.02, 0.9)', 'loser.noVote = event.year + #', 'loser.mindful = event.year + #', 'loser.again = #', 'year - c.ousted.year <= # ? [c.ousted.n]'] },
    { id: 'island', does: 'A shortage names the takeover of Taiwan for {2} years', code: ['year - place.held.year - #) / 5', 'Math.pow(#, Math.max(0, year - place.held.year', 'year - place.held.year <= #'] },
    { id: 'reaches', told: true, does: 'Distant rivals can reach each other as a great power can from rung {0}, or from rung 1 if the rivalry rises. Between rung {2} and the next in both files they come to count as neighbours; a rivalry that rises is {1} of a rung further', code: ['now.rung >= # || (now.rung >= 1 && now.trend > 0)', 'clamp(rival.rung + # * Number(rival.trend > 0) - #, 0, 1)'] },
    { id: 'fades', told: true, does: 'What the files say of rivals counts for {0} of itself after every {1} years. Fights on record take up to {2} away from what the files and the level of the world add or take, because the fitted rate counts them already; not from the files where both put the pair at rung 4 or more', code: ['Math.pow(#, Math.max(0, year - 2026) / #)', '1 - # * Math.min(1, pair.record)'] },
    { id: 'taiwan', told: true, does: 'The chance of a war over Taiwan is the reading’s, spread over the years to {0:y}. After that it is {3} of itself every {5} years', code: ['year <= #) straitWeight += moved / (# - known)', '1 / (# - known)', 'Math.pow(#, Math.max(0, year - #) / #) * moved'] },
    { id: 'distant', does: 'A distant pair whose past fights are worth more than {1} needs no reason', code: ['c.interstate > 0 || c.calm <= #', '|| c.sinceCoup <= # || troubles', 'why(c, year, types, #, 1)', 'why(target, year, types, #, 1)', 'target.calm <= #', 'target.sinceCoup <= #', 'pair.record > #'] },
    { id: 'giant', does: 'A war against a side {0} times as strong ends as those on record did, unless a nuclear power arms or protects the weaker one. A side {1} times as strong as its enemy calls none of its allies', code: ['>= # * strength[weaker]', '>= # * strength[1 - side]'] },
    { id: 'attacker', told: true, does: 'A great power attacks first in {1} of {2} wars with another state (Correlates of War), in {0} of those between equals', code: ['? # : great.has(a.iso3) ? # / # : 11 / 40'] },
    { id: 'allies', does: 'The wars that allies join kill 1/{1} as many in all as the first, but for one between great powers', code: ["friend.iso3 === 'TWN' ? # : honoured", 'pair.deaths / # / small'] },
    { id: 'sizes', told: true, does: 'Battle deaths: {0} at least a year; {1} of wars stay under {4} in all, spread evenly by ratio, the others follow {4} · u^(−1/{5}) (Clauset 2018); between great powers the logarithm of the dead has a mean of {2} and a spread of {3} (the eleven such wars since 1823, Correlates of War); a war stops growing when a side has lost {6:%} of its people in battle, and goes on at {8} deaths a year at least; a year takes {7:%1} of a side’s people at most', code: ['return Math.max(#, Math.min(warSize(', 'v < # ? 1000 * 7.061 ** u', 'Math.exp(# + # * inverseNormal(clamp(u, 0.001, 0.999)))', ': # * Math.pow(u, -1 / #))', 'const bled = { war: #, year: # }', 'Math.min(pair.deaths, Math.max(#, worst(pair) - pair.lost))'] },
    { does: 'Where the record of a fight under way names no toll, {0} a year', code: ['deaths: toll[id] ?? #'] },
    { id: 'bleed', does: 'Output of a side grows by {0:p} points less, plus {1} times the share killed, {2:p} at most; {3} of that for one of the five far from home', code: ['clamp(# + (lost / side.pop) * #, 0, #) * (away(side, pair) ? # : 1)'] },
    { id: 'trade', does: 'A war between the United States and China takes, in its first year, {1}% of output in South Korea, {2}% in Japan, {3}% in China, {4}% in the United States, {5}% in India, {6}% in Britain, {7}% in the European Union and {9}% elsewhere (Bloomberg Economics 2026). Any other war costs by the output of its smaller side against China’s share of the world’s, {12:%}. No country loses over {13:%}', code: ['{ TWN: #, KOR: #, JPN: #, CHN: #, USA: #, IND: #, GBR: # }', '(union.has(c.iso3) ? # : 9)) / # : 1)', '? 10.9 : #)', '? # / # : 1) : Math.min(1,', 'b.pop * b.gdp) / all / #)', 'Math.min(#, broken.share[c.at])', 'reopened = # * c.trade'] },
    { id: 'flight', does: 'People flee a war between states in its first two years; later years count for {0}', code: ['(year - pair.started <= 1 ? 1 : #)'] },
  ] },
  { subject: 'Nuclear weapons', rows: [
    { id: 'flashpoints', told: true, does: 'Where the world’s chance of nuclear use lies: Russia and NATO {0:%}, India and Pakistan {1:%}, Korea {2:%}, China with the United States and those it protects {3:%}, Israel and Iran {4:%}, every other pair {5:%}. The mean of two published answers, of 2022 and 2024. While Russia fights Ukraine, ({6} − {7}) / {6} of the whole lies in that war', code: ["{ 'RUS-USA': #, 'IND-PAK': #, 'KOR-PRK': #, 'CHN-USA': #, 'IRN-ISR': #, other: # }", 'const outside = (# - #) / 0.04'] },
    { id: 'bears', does: 'The other quarrels take up what the war in Ukraine leaves from {0:y} to {1:y}, and move to their later level from {2:y} to {3:y} (years judged, both levels found by `tune.ts`)', code: ['const bears = [#, #, #, #]'] },
    { id: 'alarms', does: '{0:%} of the uses come by a false alarm or a mistake, between the two that name the quarrel. Judged', code: ['const alarms = #'] },
    { id: 'able', does: 'A state begins, joins and fires as before while it has half of its largest output left, and less in proportion below that. Warheads that were fired are built again in {0} years. Judged', code: ['(full / #) * ableOf(c)'] },
    { id: 'largest', does: 'A war stops growing at {0} battle deaths, those of Iran and Iraq, the most since 1945 (Correlates of War), but for one between two great powers that do not both have the bomb', code: ['const largest = #'] },
    { id: 'nuclear', does: 'Weight of a pair in a fight within its quarrel: two nuclear powers in a clash {0}, at war {1}; one of them at war with a neighbour whom other nuclear powers arm or have promised to defend {2}, with a neighbour that stands alone {3}, with a country far away that reaches its soil {4}, any other far away {5}. No war has more than {6} in a year and no clash more than {7}. None against a side that stands alone with less than a {8}th of the output', code: ['[0, #, #][level]', '(backed ? # : #) : !reach.has(holder.iso3) ? # : #', 'Math.min(level === 2 ? # : #, judged!.nuclearUse * carried * share)', 'holder.pop * holder.gdp > # * alone.pop * alone.gdp'] },
    { id: 'weapons', does: 'A general nuclear war takes {6} weapons, and {7:%} of a pair’s uses are general at most', code: ['1 + Math.floor(# * v)', 'const most = # * Math.min(', '# + # * v : # + # * v', 'most >= # ? Math.min(#, general /'] },
    { id: 'perWeapon', does: 'The dead of each weapon of a small war stay between {3} of their low end and {4} times their high end', code: ['Math.min((a.pop + b.pop) * #, weapons', '[#, Math.min(each, #)]] }))', '# * struck.low, # * struck.high'] },
    { id: 'famine', does: 'Left without food after {0} weapons: {1:%} (the same study)', code: ['[250, number(\'nuclear-famine-regional-war\', 0.21)], [#, #]'] },
    { id: 'starves', does: 'Who starves, by income: {0} − {1} · ln(income / ${2}), between {3} and {4}, all scaled until they add up to the world’s share, {5:%} of a country at most', code: ['hungry = (c: Country): number => clamp(# - # * Math.log(c.gdp / #), #, #)', 'countries.reduce((sum, c) => sum + c.pop * Math.min(#, famine', 'c: c, share: Math.min(#, (c === a', 'round < # && famine > 0'] },
    { id: 'soot', does: 'The smoke of {0} weapons cools the world by {1} °C (Toon and others 2019), {2} of it in the first year, and fades from the third by a factor e every {3} years. A degree of cold leaves e^(−1/{4}) of those with good surroundings (judged)', code: ["number('nuclear-cooling-regional-war', 3.6)], [#, #]", 'smoke.cools * (year === smoke.year ? # :', 'year - smoke.year - 2) / #)', 'Math.exp(-chill / #)'] },
  ] },
  { subject: 'Catastrophes', rows: [
    { id: 'collapse', does: 'With lost output goes {3} · that loss of feeling safe', code: ['-# * (1 - Math.exp(-share / #))), lost', 'Math.max(35, c.life - # * lost)', 'Math.max(0.1, c.safe - # * lost)', 'c.life + 7 * regained', 'c.safe += 0.12 * regained'] },
    { id: 'regained', does: 'What a catastrophe took comes back by {0:%} a year, times e^(−{1} · the world’s own loss)', code: ['const regained = # * Math.exp(-# * worldRuin) * c.ruin'] },
    { id: 'dark', does: 'After a year that kills one person in {0} of the world, stories and dates wait {1} years. A century stops when {2} of all people die in a year', code: ['dead > last.pop / #', 'year - darkYear > #', 'year - darkYear <= 12', 'now.pop < last.pop * #'] },
  ] },
  { subject: 'Rule', rows: [
    { id: 'freeCoup', does: 'With a democracy score over {0} and an income over ${1}, the chance of a coup falls with the square of income', code: ['countries[at].libdem > # ? Math.min(1, (#']},
    { id: 'coup', does: 'After a coup the score falls {0} times lower than the fitted rule says, for what follows in later years', code: ['d.afterCoup * #, 0.02, 0.9)'] },
    { id: 'scores', does: 'A score of democracy stays between {0} and {1}, and between {2} and {3} in the year of a coup', code: ['(blow + 0.1) : blow), #, #)', 'd.afterCoup * 0.8, #, #)'] },
    { id: 'loose', does: 'The year’s luck with democracy is shaped like score^{0} · (1 − score)^{1}, {2} of its highest at least, with tails of {3} degrees of freedom at least, {4} at most in a year (as in the fit)', code: ['level ** # * (1 - level) ** #', 'Math.max(#, (level', "Math.max(#, d.tails)", 'clamp(shock * weight, -#, 0.35)'] },
    { id: 'pull', does: 'What the score and the income of a country predict for its democracy moves it by {0} of the fitted', code: ['+ # * (d.base + d.level * c.libdem'] },
    { id: 'falls', does: 'Without a coup, what a fall takes beyond {0} in a year counts by {1}', code: ['blow < -# ?', '? -0.1 + # * (blow', '(blow + #)'] },
    { id: 'stirred', does: 'A slump is a fall of income of more than {0:%} in one of the last three years, and a coup counts for the {1} years after it, as in the fit', code: ['Math.min(...c.past3) < -#', 'Number(c.sinceCoup <= #)'] },
    { id: 'marches', told: true, does: 'A march in the last {1} years moves rises of the score to a country, and arrests move falls: {0} times the luck, with the world’s total put back', code: ['c.repressYear <= 2 ? # : 1', 'c.repressYear <= # ?', 'c.protestYear <= 2 ? # : 1', 'c.protestYear <= # ?'] },
    { id: 'wave', does: 'The world’s wave moves a country by {1} times itself at a score of {0} / 2, and less towards both ends (as in the fit)', code: ['(1 - Math.abs(2 * c.libdem - #)) * #'] },
    { id: 'regime', does: 'The mark that a move of democracy is held against follows by {1} of the distance a year. Under a score of {2}, after a protest in the last two years, a move is an uprising', code: ['moved < -# || moved > 0.12', 'c.reference += # * moved', 'protest && c.reference < #'] },
    { id: 'votes', does: 'The ruling bloc’s votes move by {0} times the growth of the last two years, between −{1} and +{2}, less {3}; every bloc’s by a luck of {6}. This counts in full {5} above a score of {4}, and not at all under it, where the rulers gain {7} and the others lose {8}. No bloc falls under {9:%}', code: ['clamp((c.past3[1] + c.past3[2]) * #, -#, #) - #', 'clamp((c.libdem - #) / #, 0, 1)', "open * (# * draws.normal('votes', bloc.actor, year)", '(1 - open) * (holds ? # : -#)', 'Math.max(#, bloc.share)'] },
    { does: 'Nobody votes in a year that kills over {0:%} of a people, nor for three years after a catastrophe that took over {1} of output in logarithms, while its shock is above {2}', code: ['c.killed > # * c.pop || (c.ruin > # && c.shock > #)) return', 'c.noVote = year + (# < c.gdp ? 2 : #)'] },
    { id: 'putOff', does: 'Of the votes that change nothing {1} are told', code: ["draws.uniform('vote put off', c.at, year) < #", "draws.uniform('vote told', c.at, year) < #"] },
  ] },
  { subject: 'The sides’ moves', rows: [
    { id: 'push', does: 'Heat of a divide: a bargain moves it by {0}, a campaign by +{1}, a protest by +{2}, repression by +{3}, a split by +{4}', code: ['{ bargain: #, campaign: #, protest: #, repress: #, split: #, arm: #, fight: #, settle: # }'] },
    { id: 'strain', does: 'Strain of a year: {0}, plus {1} times a fall of income, {2} with fighting, {3} after a coup, {4} in a year of elections, {5} times the shock, {6} with a war next door, and a luck of {7}', code: ["clamp(# + # * Math.max(0, -c.change) + # * Number(c.civil > 0) + # * Number(year - c.coupYear <= 2) + # * Number(election !== null && (year - election.next) % election.every === 0) + # * c.shock + # * Number(c.borders.some((at) => countries[at].civil === 2)) + # * draws.normal('strain', c.at, year), 0, 1)"] },
    { id: 'pull', does: 'Heat returns to the file’s rung by {0} of the distance a year. The rung drifts by {1} · trend a year for {2} years. For {3} years after a settlement heat falls by {4} more', code: ['divide.heat += # * (divide.rung + # * divide.trend * Math.min(#, year - from) - divide.heat)', 'year - divide.settledIn < #) divide.heat -= #'] },
    { id: 'loud', does: 'A side moves in a year with a chance of {0} + {1} · heat + {2} · strain. The first side moves in {3} of cases', code: ['const loud = # + # * divide.heat + # * strain', "draws.uniform('who acts', id, year) < #"] },
    { id: 'bounds', does: 'At peace a side fights {0} as often as its habits say, and heat stays under {2}. No side settles under a heat of {1}. In open fighting heat is {3} at least and {4} at most', code: ["(entry === 'fight' && c.civil === 0 ? # : 1)", 'divide.heat < #', 'clamp(divide.heat, 0, #)', 'Math.max(#, divide.heat)', 'Math.min(#, divide.heat)'] },
  ] },
  { subject: 'Health and births', rows: [
    { id: 'steadier', does: 'The luck with life expectancy shrinks no further from {1} + {2} years on', code: ['Math.exp(-# * clamp(c.life - #, 0, #))'] },
    { id: 'lowest', does: 'Child deaths never fall under {0} per 1,000, the lowest the United Nations projects for 2100', code: ['const lowest = #'] },
    { id: 'healthiest', told: true, does: 'A country that falls behind the line of the healthiest with its income comes back {0:%} of the distance a year', code: ['rise + # * left)'] },
    { id: 'nearing', does: 'Within {0} years of life, or {1:%} of child deaths, of the line of the healthiest a poor country gains on it in step with what is left', code: ['near: # * (1 - edge.rising) })\n      c.child', 'left: oldChild - before.child, near: # *'] },
    { id: 'outgrown', does: 'How far a country outgrows the average person’s is an average that moves by {0:%} a year towards the growth of the year', code: ['c.outgrown += # * (c.change - usualGrowth'] },
    { id: 'rises', told: true, does: 'The line of the healthiest rises on from ${1} a person. Under ${0} its rise halves every {2} years', code: ['const rises = { none: #, full: #, half: # }'] },
    { does: 'Child deaths move by −{0:%} to +{1:%} in a year', code: ["draws.normal('child', c.at, year), -#, #)"] },
    { id: 'tie', told: true, does: 'Child deaths and life expectancy that never went together each give way by half of the distance (1/{0})', code: ['c.child -= beyond / #; c.life += (beyond / 2)'] },
    { does: 'Life expectancy stays between {0} and {1}', code: ["draws.normal('life', c.at, year)), #, #)", 'c.life = Math.max(35,'] },
    { id: 'settle', does: 'Where births settle once they are low: the point fitted for the start, with the spread of the century and that of the country, plus {0} · (births at the start, {1} at most, − {2}). Between {3}, the fewest on record (South Korea in 2023), and {4}. fit.py reads the point with the same numbers', code: ['steady = settle.middle + # * (Math.min(entry.fertility, #) - #)', "draws.normal('settled births', at, 0), #, #)"] },
    { id: 'near', does: 'Under {0} births a woman the luck of a country is {2} a year, and births stay between {3} and {4}', code: ['if (c.fertility > #) c.fertility *=', 'own: # * (c.settle - now)', "+ nearing(c.fertility) + # * draws.normal('births', c.at, year), #, #)"] },
    { id: 'simpleFades', does: 'The part of the best simple rule in births and life expectancy fades from {1} years after the start, the longest any past start has tested it, and is gone after {0}', code: ['clamp((# - ahead) / #, 0, 1)'] },
    { id: 'seldom', does: 'Births make up {1} of the distance to the country’s plain path each year', code: ['step > 0 ? # * step : step', '- # * Math.log(c.fertility / c.birthPath)'] },
    { id: 'infants', does: 'Those who die under five have lived {0} years, the newborn {1} of a year at the end of their first', code: ['5 * left + # * (alive - left)', 'Math.exp(-# * rates[0])'] },
    { does: 'A country’s plain path of births rises by {0:%} a year at most. A rate of dying counts as {1} a year at most, and a country keeps {2} people at least', code: ['Math.min(#, fallOf(c.birthPath))', 'Math.min(#, group === 0 ? early(c.child)', 'Math.max(#, pop)'] },
    { id: 'women', does: 'The share of women from 15 to 49 nears {0:%}, by 1/{1} of the distance a year', code: ['c.women += (# - c.women) / #'] },
  ] },
  { subject: 'Moves of people', rows: [
    { id: 'size', does: 'Migration a person goes with (people / 10 million)^−{0}, between {1} and {2}. The gap in income counts down to {3} in logarithms', code: ['clamp((c.pop / 1e7) ** -#, #, #)', 'Math.max(#, Math.log(c.gdp / leaders))'] },
    { does: 'Net migration stays between −{0:%} and +{1:%} of a people a year, {2:%} after arrivals and departures are matched, by a factor of {3} at most', code: ["draws.normal('migration', c.at, year), -#, #)", '(c.migration > 0 ? fit : 1 / fit), -#, 0.06)', '(2 * arrive) : 1, 0.25, #)', '(far * far + 4 * arrive * leave)'] },
    { id: 'young', told: true, does: 'People leave at rates by age: fewer go in step with the share aged {0} to {1}', code: ['ages.slice(#, #)'] },
    { id: 'home', does: 'Of the refugees abroad {1} are still counted as refugees a year later', code: ['c.interstate < 2 ? # * c.abroad : 0', '(c.abroad - home[c.at]) * #', '0.98 * c.guests'] },
    { id: 'flee', does: 'In a year {0:%} of a people flee at most, with a luck of {1}', code: ['Math.min(c.pop * #, ((c.civil', "Math.exp(# * draws.normal('flight', c.at, year))", 'Math.max(0, # * countries[at].pop'] },
    { id: 'leaders', told: true, does: 'The rich whose income a country’s is set beside are the richest {0:%} of the world’s people', code: ['let left = # * countries.reduce((sum, c) => sum + c.pop, 0)'] },
    { id: 'mostLeave', does: 'No age loses more than {0:%} of its people to migration in a year. The Gulf takes half at most from an age of the countries its workers come from', code: ['const mostLeave = #', '# * place.ages[at])'] },
    { id: 'gulf', told: true, does: 'In the six Gulf states some of those aged {0} to {1} go home each year, a share of its own for each read off the United Nations’ projection, and as many aged {2} to {3} come, to and from the countries they are counted from', code: ['for (let at = #; at < #; at++) {\n      const goes = home * host.ages[at]', 'for (let at = #; at < #; at++) for (const { place, share } of origins)', '(gone * share) / #'] },
    { id: 'come', does: 'Coming and going takes {1:%} of a sending country’s people a year at most', code: ['Math.min(# * people(hosts), # * people(sending))'] },
    { id: 'groups', does: 'A country in peace counts as poor for those who leave it under {0:%} of the income of the 13th richest ($30,000 in 2019)', code: ['c.gdp / frontier < #'] },
    { id: 'settling', told: true, in: 'hosts', does: 'What those who arrive change in output a person stays as it is for five years and then moves in {0} equal steps to where it is after 20', code: ['(hosting.late[k] - hosting.soon[k])) / #', 'closing.slice(0, 15)'] },
    { id: 'unsafe', told: true, does: 'More homicides that go with arrivals lower the share who feel safe by {0} · ln(homicides), the slope used where no survey asked', code: ['c.safe - # * Math.log(1 + c.came'] },
    { id: 'schedule', does: 'The peak of the ages of movers: {0} for all, {1} for those who arrive, {2} for those who leave. The schedule is the United Nations’', code: ['moving = movers(#), arriving = movers(#), going = movers(#)'] },
  ] },
  { subject: 'Energy, carbon and warming', rows: [
    { id: 'pace', does: 'The pace of clean power is e^({0} · z)', code: ["Math.exp(# * draws.normal('clean pace', 0, 0))"] },
    { id: 'clean', does: 'Extra clean power: {0:%} a year · pace, along an S-curve {1} years wide, plus {2} of what new technologies add. Its middle year is {3:y}, give or take {4} years, drawn once for each century. China is {5} years ahead', code: ['ahead ? # * cleanPace * logistic((when - cleanYear) / #) + helped.clean * # : 0', "cleanYear = # + # * draws.normal('clean year', 0, 0)", 'CHN: cleanOf(year + #)'] },
    { id: 'cleanCut', does: 'It cuts a country’s carbon by {0} + {1} · ln(income / $8,100) of itself, between {2} and {3}', code: ['extraClean * clamp(# + # * x.income, #, #)'] },
    { id: 'carbonCap', does: 'Carbon dioxide stays between {0} and {1} tonnes a person a year, and starts from {2} at least', code: ['- cleaner), #, #)', 'Math.max(#, entry.co2'] },
    { id: 'cleanMost', does: 'The clean share of power starts between {0:%} and {1:%}. In log-odds it stays between −{2} and {3}: 0.2% and 98%', code: ['entry.cleanPower ?? 0.3, #, #)', '+ cleanTrend + extraClean, -#, #)'] },
    { id: 'cleanAir', does: 'Clean air gains {0} times the extra clean power, for those who lack it', code: ['extraClean * #) * (1 - c.cleanAir)'] },
    { id: 'energyAnswer', told: true, does: 'How energy answers income stops changing above {0} steps of e over $8,100: the income of the United States today', code: ['const richest = #'], in: 'energy' },
    { id: 'wired', does: 'The share of demand that power stations meet rises by {0} times what clean power gains beyond its usual pace, both in log-odds: that sets the two scenarios of the International Energy Agency apart', code: ['power.wiredTrend * years + # * extra'], in: 'energy' },
    { id: 'supply', does: 'As clean power replaces fuel, coal goes first: the last fossil power carries {0:%} less carbon', code: ['1 - # * Math.min(1, Math.max(0, (clean - cleanAtStart)'], in: 'energy' },
    { id: 'energyMissing', does: 'Where nobody measured the energy a person uses at a past start: {0} kilowatt-hours at $8,100, and {1}% more for each 1% more income', code: ['entry.energy ?? # * Math.exp(# * (Math.log(entry.gdp) - 9))'] },
    { id: 'ships', does: 'Ships and aircraft between countries gave off {0} billion tonnes of carbon dioxide in 1980, {1} in 1990 and {2} in 2000 (Global Carbon Budget)', code: ['from < 1985 ? # : from < 1995 ? # : from < 2015 ? # : #'] },
    { id: 'coal', does: 'Under the limit of coal, clean power is {1:%} of a country’s energy at most', code: ['number => # * c.energy * (1 - Math.min(#, c.plug * c.clean))'] },
    { id: 'poorEnergy', does: 'Under ${0} a person a country that uses less energy than others at its income comes up towards them', code: ['poor = Math.log(#) - 9'], in: 'energy' },
    { id: 'saved', does: 'The world needs {0:%} less energy for a unit of output each year at most', code: ['Math.log(energyNew / energyLast) - #'] },
    { id: 'output', does: 'The world’s output grows by {0:p} log points a year at most. More is not made', code: ['Math.log(gdpNew / last.gdp) - #)\n    if (over'] },
    { id: 'energy', does: 'What the world asks for in energy grows by {0:%} a year at most. What is missing is taken from the next year’s growth', code: ['Math.max(0, wanted - #)'] },
    { id: 'quickest', does: 'It falls by {1:%} a year at most over {0} years and {3:%} over {2}, as fast as in Sweden, the quickest rich country; before those years have passed, over the years there have been. Once {4:%} of power is clean the most allowed rises, up to twice as much when all of it is', code: ['quickest = [[#, #], [#, #]]', '(clean - #) / 0.2'] },
    { id: 'startPace', does: 'What sets China’s and India’s carbon apart from the rule in 2026 is held within {0:%} a year', code: ['clamp(pace / 100 - burned + cleaner, -0.06, #)'] },
    { id: 'carbonLuck', does: 'A country’s luck with carbon counts for {0} of the fitted, and growth beyond {1:%} a year does not move its carbon', code: ['# * burn.yearly', 'clamp(change, -#, 0.15)'] },
    { id: 'land', does: 'In past starts land use adds {5} billion tonnes a year throughout', code: ['const land = # - (4 - landEnds) * Math.min(1, (year - 2025) / #)', "draws.uniform('land', 0, 0), p10: #, p50: #, p90: # })", '(ahead ? land - removal : #)'] },
    { id: 'tonne', does: 'The spread of warming per tonne is the width of the published range over {1}. No less than {0} °C for 1,000 billion tonnes', code: ['Math.max(#, heating.value + ((heating.high - heating.low) / #)'] },
    { id: 'luck', does: 'What the century’s draw adds to the other gases comes in over {0} years', code: ['Math.min(1, years / #)'], in: 'climate' },
    { id: 'alike', does: 'At the top of the published cost of a degree, {1} points above its middle, countries stand {0} of the way to one cost for all', code: ['# * clamp((worldDamage - number(\'damage-world\', 2.9)) / #, 0, 1)'] },
    { id: 'pattern', does: 'The cost of heat goes in a line from an average of {0} °C to {1} °C above that, and on past both, from −{2} to {3} of that distance', code: ['clamp((c.heat - #) / #, -#, #)'] },
    { id: 'past', does: 'Warming was {0} °C in 1970 and {5} in 2025, in ten-year averages', code: ['[[1970, #], [1980, #], [1990, #], [2000, #], [2010, #], [2025, #]]'], in: 'climate' },
  ] },
  { subject: 'Life score and endings', rows: [
    { id: 'safe', does: 'Feeling safe stays between {1} and {2}', code: ['c.safe + # * change, #, #)'] },
    { id: 'fear', does: 'The fear that battle deaths bring goes by the square root of their share. Before 1989 a conflict counts as {5} dead and a war as {6}', code: ['(1 - # * Math.min(1, Math.sqrt(dead / #))) * (home ? # : 1)', 'c.warLoss > #', '(now - c.fear) / #', '[0, #, #][entry.civil]'] },
    { id: 'free', does: 'What people told a survey counts in full from a score of democracy of {0}, and in step with the score under it. What homicides say makes up the rest', code: ['clamp(entry.libdem / #, 0, 1)'] },
    { id: 'comfort', does: 'Comfort is counted from ${0} a day', code: ['const comfort = 1 - bell((Math.log(#) - c.mu) / c.spread)'] },
    { id: 'hot', does: 'Local warming is {1} °C at the start plus {2} for each degree of the world’s', code: ['bell(# - (c.heat + # + # * (warming - chill - warmingAtStart)))'] },
    { id: 'endings', does: 'A century ends in ruin with {0} of the people of the start or fewer, in collapse under {1} of the income', code: ['last.pop < first.pop * #', '(# * first.gdp)', 'last.behind > #', 'last.living > #', 'if (mean < #) behind'] },
  ] },
  { subject: 'Stories and dates', rows: [
    { id: 'conditions', does: 'Conditions of a story: boom over {0:%} growth in three years’ average, slump under −{1:%}, rich over ${2}, poor under ${3}, democracy over a score of {4}, autocracy under {5}, ageing with over {6:%} aged 65, young with over {7:%} of adults under 25, cheap power over {8:%} clean at home or {9:%} in the world, oil in decline under {10} of today’s use, debt over {11}% of output, living well with every part of the score over {12}, a warm world from {13} °C and a hot one from {14} °C, as cooled by smoke that year', code: ['c.past3[2]) / 3 > #', 'c.change < -#', 'c.gdp > #', 'c.gdp < #', "case 'democracy': return c.libdem > #", "case 'autocracy': return c.libdem < #", 'c.old > #', 'c.youth > #', 'c.clean > # || now.cleanEnergy > #', 'now.oil < #', 'c.debt > #', 'c.weakest > #', "case 'warming2': return warming - chillIn(year) >= #", "case 'warming3': return warming - chillIn(year) >= #"] },
    { does: 'A protest counts for 2 years, a coup for {0}, a settlement for {1}, a truce for 1', code: ["case 'coup': return year - c.coupYear <= #", 'year - c.settlementYear <= #'] },
    { does: 'A shortage names last year’s blow to the whole world where the seller still feels over {0} of it, a slump over {2}. A slump names a disaster that cost {1:%} of output or more', code: ['place.shock > # && year - jolt.year <= 1', 'if (hazard.damage >= #) c.blow', 'c.shock > # && year - jolt.year <= 1'] },
    { id: 'plans', does: '{0:%} of goals and building sites are late with nothing to stop them', code: ["draws.uniform('plan', date.id, year) < #"] },
  ] },
  { subject: 'Learned from the past (`tune.ts`)', rows: [
    { id: 'half', does: '{0} of a steady error of past starts is tried as a shift and left out. Ranges are stretched by {1} at most. Each earlier start runs {2} times', code: ['round(# * average((set) => set.lean[name]))', 'Math.min(#, Math.max(1, average(', "runs: { type: 'string', default: '#' }"], in: 'tune' },
  ] },
]

/** Pieces of the engine whose numbers say nothing about the world: places in lists, bounds that keep a logarithm finite, and forms the fitting scripts share. */
const plain = [
  // The bell curve, places in `scales`, the first year, and how many events are remembered or cited.
  'share * hosting.homicides[k], 0)), 0.1, 0.95)', 'strays * 0.3989 *', 'came: [0, 0, 0], beyond: [0, 0, 0], closing: Array.from({ length: 20 }, () => 0)', '0.2316419', '0.3989422804014327', '0.31938153', '0.356563782', '1.781477937', '1.821255978', '1.330274429', '{ onset: 0, rise: 1, coup: 2, between: 3, less: 4, more: 5, atOnce: 6, afar: 7, bare: 8, shown: 9, fresh: 10, calm: 11, wins: 12, count: 13 }', '(cap === Infinity ? 1 : 6)', 'Math.max(1e-9, chance', 'usualShock = 1 + 0.8 *', '(100 * come[c.at])',
  'from >= 2025', 'from < 2025', '? 2026 : -1', '.slice(0, 5)', '.slice(0, 6)', 'place.recent.length > 24', 'within = 3, most = 3', '[step] of [2, 3, 4]', 'const step of [2, 3, 4]', '9999', 'let darkYear = -99', 'c.at * 16 + at', 'year - event.year <= 40',
  // Years without AI, and numbers of parameters.json repeated for a run without that file.
  "drawn('ai-power-share', { low: 4.4, value: 9, high: 20 }) / 100", "drawn('harvest-spread-per-degree', { low: 4, value: 10, high: 20 }) / 100", "drawn('grain-price-per-lost-harvest', { low: 3.8, value: 4.5, high: 5.6 })", "(drawn('energy-saving-yearly', { low: 1.36, value: 1.6, high: 1.89 }) - number('energy-saving-yearly', 1.6)) / 100", 'Math.log(c.pop) - 16) + dearness', 'Math.abs(c.calm - 1) < 0.01',
  // Bounds that fit.py holds too.
  '0.001, 0.999))), 1000, most)', 
    '? 2300 :', '/ 100) * Math.exp(', "?? { low: 0.27, value: 0.45, high: 0.63 }", "number('damage-hot-country', 3)", "number('mass-campaign-succeeds', 0.34)", '{ low: 0.22, value: 0.41, high: 0.75 }', 'pair.record > 0.1', 'Math.max(1000, pair.deaths', 'step < 4', '{ low: 5, value: 9.6, high: 10.2 }) / 100', "number('nuclear-cooling-small-war', 1.25)", "number('nuclear-cooling-great-power-war', 7.5)", "number('damage-cool-country', 0.5)", "number('warming-other-gases', 0.1)", "number('warming-other-gases-most', 0.3)", '{ low: 0.01, value: 0.1, high: 0.19 }', '{ low: 2.1, value: 4.2, high: 7.5 }', "number('growth-long-run-spread', 1.1)) / 100", '{ low: 0.6, value: 2.9, high: 15 }', '{ low: 1, value: 2, high: 3 }', '{ low: 0, value: 10, high: 28 }) / 100', '(100 * taken)', "number('warming-today', 1.37)", "number('power-share-of-carbon', 0.41)", "number('refugees-per-war-death', 18)", "number('refugees-to-neighbours', 0.65)", "{ low: 80_000, value: 330_000, high: 510_000 }", "number('nuclear-famine-small-war', 0.04)", "number('nuclear-famine-regional-war', 0.21)", "number('nuclear-famine-great-power-war', 0.76)", '{ low: -2, value: 10, high: 23 }) / 100',
  // Years, units and shares of an average.
  '(year - 2026)', 'worth.base / 100', 'c.outlook !== null && year <= 2031', 'ahead && year <= 2031 ? reined', 'round < 6', 'Math.log(left) - 9', 'year - remote + 3 > 0', '(from - 10)) / 10', 'shipsAtStart + 4', '(technology.years.p10 - 2026)', "p90: technology.years.p90 }) - 2026", 'mean = shares.reduce((sum, share) => sum + share, 0) / 4', 'co2 / 1e9', '* 1e9', '/ 1e9', '1e9 * Math.max(least', '1e9 * least', 'Math.log(gdp) - 9', '* 1e6', 'worldDamage / 100', '/ 10)', '/ 10,', '/ 10\n', '[[1970', '[1980', '[1990', '[2000', '[2025', '(year - 2025)', '(year - 2000)', '(year - 2050)', '.slice(0, 25)', '3, 2)', '], 3)', '], 3, 1)', '], 4)', '], 4, 2)', '], 4, 1)', '/ 3 >', '(c.past3[0] + c.past3[1] + c.past3[2]) / 3',
  // The counts of UCDP and who attacks first, said once more where the rows above have them.
  'dead >= 1000 ? 2 : dead >= 25 ? 1 : 0', 'divide.rung >= 4 || divide === worst', 'Math.min(0.5, judged!.nuclearUse * outside)', '[bears[3], late]', 'pair.level === 0 && dead >= 25', '0.5 : great.has(friend.iso3) ? 11 / 40 : 29 / 40',
  // Forms and bounds shared with fit.py and pairs.py.
    'fading - 2000) / 10', '1 - 0.5 ** (ahead', '(c.life - 70) / 10', '(entry.life - 70) / 10', '(life - 70) / 10', 'clamp(c.life, 50, 85) - 65', 'Math.max(1e-3, shareOver', 'most < 4', 'Math.pow(tide.carry, 0.1)', 'c.life - 80', 'year - c.warYear <= 5', 'Math.max(-1.5, years)', 'Math.log(lowest) + 0.3', 'c.child - 3', 'c.birthPath > 2.1', 'clamp(Math.log(c.co2), -4, 4)', 'c.past * 0.93', 'Math.pow(carry, 0.1)', 'year === 2031', '? 0.07 : 0)', '-5 * Math.log', '-6 * Math.log', 'c.libdem - 0.4', 'Math.log(c.gdp) - 9', 'Math.min(1e8, c.pop)) - 16', '-0.15, 0.15) * 10', '-c.calm / 5', '(c.youth - 0.25) * 10', 'Math.max(1.5, Math.exp(c.child + c.infantGap + 3))) - 3', '-c.sinceCoup / 6', '0.2216', '7.061', 'year - c.warYear <= 11',
  // The middles of a hundred equal parts of a range.
  'Array.from({ length: 100 }, (_, k) => Number(fromQuantiles({ u: (k + 0.5) / 100, p10: p10, p50: p50, p90: p90 }) >= least)).reduce((sum, value) => sum + value, 0) / 100',
  // Bounds that hardly ever hold.
  'clamp(libdem, 0.02, 0.95)', 'clamp(bell(c.fury), 0, 0.99999)', 'clamp(entry.cleanAir', ', 0.02, 1), to70Gap', 'clamp(c.cleanAir + ', ', 0.02, 1)\n', 'Math.min(0.5, Math.exp(child) / 1000)) / 5', 'Math.min(0.99, alike', '(Math.log(c.pop) - 16) + places[c.iso3])', 'starved: Math.min(0.95, famine', '-usual[Math.min(20, Math.floor(at / 5))]', 'if (at < 5) small', 'older: 0.5', 'Math.min(0.99, Math.max(0, c.killed', '(1 - lost) ** 5', 'Math.exp(c.child) / 1000', '(entry.born * c.pop) / 1000 / births), -0.1, 0.1)', 'Math.max(1, (entry.died * c.pop) / 1000 - small) / others), -0.25, 0.25)', 'if (at < 5) small += c.ages[at] * rates[0]; else others += c.ages[at] * rates[Math.min(20, Math.floor(at / 5))]', 'c.buried *= 0.896', '-0.08, 0.06)', '(c.life - years) / 9, -4.5, 5)',
  // Ages in groups of five, and the schedule of ages at which people move (United Nations).
  'new Float64Array(101)', 'group * 5', 'first >= 100', 'ages[100] += thousands * 1000', 'first + 5', 'thousands * 200', 'at <= 100', 'at < 80', 'c.ages[100]', 'at >= 65', 'at >= 15', 'at < 25', 'at < 65', 'first = 10; first < 55; first += 5', 'first / 5 - 2', ') / 5\n', 'Math.min(20, group + 1)', 'group <= 20', 'group === 20 ? 100 :', 'group === 20 ? 0 :', '* 5 + 4', '-5 * rate', '5 * left', 'rounds: 12', 'length: 101', '0.0215', '0.105', '0.0694', '0.112', '0.391', '0.0028', 'x <= 85', '1e7', '1000 *', '/ 1000', 'weapons <= 3', 'weapons < 1000', "[[0, 0], [100, ", '[250, ', "[4400, number(", '-99', 'Math.pow(part.carry, 0.1)', 'Math.pow(rule.carry, 0.1)', 'Math.log(10) - c.mu', 'divide.rung >= 4 && !divide.away', 'warming >= 3', 'entry.infant - Math.log(Math.max(1.5', "'warming-per-1000-gtco2'",
]

export type Match = { values: number[]; spans: [number, number][] }
const read: Partial<Record<Source, string>> = {}
/** The source with its comments blanked, so that a number in a comment never stands for one in the code. */
export function sourceOf({ of }: { of: Source }): string {
  return (read[of] ??= readFileSync(sources[of], 'utf8').replace(/('(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (all: string, words: string | undefined) => (words === undefined ? all.replace(/[^\n]/g, ' ') : all)))
}
const literal = String.raw`-?\d[\d_]*(?:\.\d+)?(?:e-?\d+)?`
const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s*\n\s*/g, String.raw`\s*`)
/** Where a piece stands in a source, and its numbers. A piece that stands in several places must have the same numbers in each. */
export function find({ piece, of }: { piece: string; of: Source }): Match {
  const pattern = new RegExp(piece.split('#').map(escaped).join(`(${literal})`), 'g')
  const found = [...sourceOf({ of: of }).matchAll(pattern)]
  if (found.length === 0) throw new Error(`${sources[of]} no longer holds “${piece}”. Look for the number that changed, then correct scripts/century/typed.ts`)
  const values = found.map((match) => match.slice(1).map((text) => Number(text.replaceAll('_', ''))))
  if (new Set(values.map((entry) => entry.join())).size > 1) throw new Error(`${sources[of]} holds “${piece}” with different numbers`)
  return { values: values[0], spans: found.map((match) => [match.index, match.index + match[0].length]) }
}
/** The numbers of one row, in the order of its `#`. */
export function numbersOf({ row }: { row: Row }): number[] {
  return row.code.flatMap((piece) => find({ piece: piece, of: row.in ?? 'engine' }).values)
}
/** One number by the name of its row, for the text of the guide and for scripts that hold the engine to the same bound. */
export function typedNumber({ id, at = 0 }: { id: string; at?: number }): number {
  const row = typed.flatMap((group) => group.rows).find((entry) => entry.id === id)
  if (!row) throw new Error(`typed.ts has no row ${id}`)
  const value = numbersOf({ row: row })[at]
  if (value === undefined) throw new Error(`Row ${id} of typed.ts has no number ${at}`)
  return value
}
/** Numbers of the engine that neither a row nor `plain` covers, by line. 0, 1 and 2 are not looked for. */
export function uncovered(): { line: number; number: string; text: string }[] {
  const source = sourceOf({ of: 'engine' }), covered = new Uint8Array(source.length)
  const mark = (spans: [number, number][]): void => { for (const [from, to] of spans) covered.fill(1, from, to) }
  for (const row of typed.flatMap((group) => group.rows)) if ((row.in ?? 'engine') === 'engine') for (const piece of row.code) mark(find({ piece: piece, of: 'engine' }).spans)
  for (const piece of plain) for (let at = source.indexOf(piece); at >= 0; at = source.indexOf(piece, at + 1)) covered.fill(1, at, at + piece.length)
  const lines = source.split('\n')
  return [...source.matchAll(/(?<![\w$.])\d[\d_]*(?:\.\d+)?(?:e-?\d+)?/g)].filter((match) => !['0', '1', '2', '1e-6', '1e-4'].includes(match[0]) && covered[match.index] === 0).map((match) => {
    const line = source.slice(0, match.index).split('\n').length
    return { line: line, number: match[0], text: lines[line - 1].trim().slice(0, 160) }
  })
}
