import type { Quote } from '../../model/catalogue.ts'
import type { CountryRow } from '../../model/countries.ts'
import strugglesData from './struggles.json' with { type: 'json' }

/**
 * Local events: what happens to one country, good news or bad (a debt crisis in France, malaria deaths falling tenfold
 * in Nigeria). Each family names the Wikipedia tables of src/data/world/country-tables.ts whose rows Jev reads with
 * it, the country's own article on the subject, and its events. Every event is asked of Jev for every country it
 * applies to, with and without superintelligence, by 2035, 2050 and 2100; the events of one family in one country
 * share one request. Jev also says how each changes when the country's state breaks down or it goes to war, and
 * whether the events marked `breaks` can break its state.
 *
 * Besides the families asked of every country, each country has its own struggles (the ELN in Colombia, pension
 * strikes in France): research agents proposed them from its Wikipedia articles, and `npm run struggles` kept those
 * whose quotes it found word for word (src/data/deep/struggles.json). They form the family `own`.
 */

/** Good or bad for how a woman of the low or middle class lives there; neutral for what is political and not clearly either. */
export type LocalTone = 'good' | 'bad' | 'neutral'
/**
 * A rule for the countries an event is asked for: a figure in a table at least `above` (or below `below`; any figure
 * when neither is given), or the sentences quoted from the family's article on the country naming a word (malaria,
 * for which Wikipedia has no table by country).
 */
export type LocalRule = { table: string; above?: number; below?: number } | { mentions: string }
export type LocalEvent = {
  id: string
  tone: LocalTone
  /** The headline in a future's chronicle, with {country}. */
  title: string
  /**
   * What Jev judges, with {country} and its date: either {year} ("between 2026 and the end of {year}"), or, as the
   * research agents wrote each country's struggles, `yes` ending on {by} ("by the end of 2050", "before 2050") and `no`,
   * its exact negation, on {before} ("before the end of 2050", "before 2100").
   */
  yes: string
  no: string
  /** The countries it is asked for, those that meet any of its rules; every country when null. */
  applies: LocalRule[] | null
  /** Asked whether it makes the country's state break down (a debt crisis, a famine, a coup). */
  breaks?: boolean
}
export type LocalFamily = {
  id: string
  name: string
  /** The country tables whose rows are sent with its events, besides `localContext`. */
  tables: string[]
  /**
   * The country's own article on the subject, the first of `articles` that exists ("Economy of {country}"), and the
   * pattern its quoted sentences match.
   */
  topic: { articles: string[]; pattern: string } | null
  /**
   * Where the family is not asked: a country that a sentence matching `pattern` names, in its own article or in
   * `article` (Egypt, "In October 2024, the WHO certified Egypt to be malaria-free").
   */
  unless?: { pattern: string; article: string }
  /**
   * Events of the family that tell opposite stories (malaria deaths falling tenfold, malaria resurging): in a future,
   * one country does not see both within `apartYears` of each other. Never an event that `breaks`: only those move
   * other things, so the wars, breakdowns and catastrophes of a future stay as they are.
   */
  apart?: [string, string][]
  events: LocalEvent[]
}

/** The rows every family is sent with, for the size and the direction of the country. */
export const localContext = ['population', 'income', 'growth', 'hdi', 'fragility']

/**
 * The families asked of every country they apply to. Tables, events and articles were proposed by research agents
 * (research/v0.5/local/<family>.json); each table was read by scripts/try-table.ts. Events whose tone would be a
 * political judgment were left out (a share of residents born abroad), as were duplicates across families.
 */
export const localFamilies: LocalFamily[] = [
  {
    id: 'debt',
    name: 'Debt',
    tables: ['debt', 'external-debt', 'external-debt-gni', 'inflation'],
    topic: { articles: ['Economy of {country}'], pattern: 'public debt|government debt|national debt|sovereign debt|external debt|debt-to-GDP|default|restructur|IMF|International Monetary Fund|credit rating|Paris Club|bailout|bond|deficit|austerity|debt relief|Moody|Fitch|Standard & Poor' },
    apart: [['spiral', 'cut']],
    events: [
      {
        id: 'default',
        tone: 'bad',
        title: '{country} defaults on its debt',
        yes: "{country}'s government fails to pay interest or principal on its sovereign debt when due, or announces it will stop paying (a default, including one on external debt alone), at some time between 2026 and the end of {year}.",
        no: "{country}'s government never fails to pay interest or principal on its sovereign debt when due, and never announces it will stop paying (no default, including none on external debt alone), at any time between 2026 and the end of {year}.",
        applies: [{ table: 'external-debt', above: 10 }, { table: 'debt', above: 40 }],
        breaks: true,
      },
      {
        id: 'imf-rescue',
        tone: 'bad',
        title: '{country} turns to the IMF for a rescue loan',
        yes: '{country} agrees a new IMF programme for balance-of-payments or debt problems, of an amount above 100% of its IMF quota, at some time between 2026 and the end of {year}.',
        no: '{country} never agrees a new IMF programme for balance-of-payments or debt problems of an amount above 100% of its IMF quota, at any time between 2026 and the end of {year}.',
        applies: [{ table: 'external-debt-gni', above: 30 }, { table: 'inflation', above: 10 }],
      },
      {
        id: 'restructuring',
        tone: 'bad',
        title: '{country} restructures its debt',
        yes: "{country}'s government agrees with its creditors to restructure its sovereign debt (longer maturities, lower interest or a write-off) at some time between 2026 and the end of {year}.",
        no: "{country}'s government never agrees with its creditors to restructure its sovereign debt (longer maturities, lower interest or a write-off) at any time between 2026 and the end of {year}.",
        applies: [{ table: 'debt' }],
      },
      {
        id: 'spiral',
        tone: 'bad',
        title: 'Debt passes 150% of GDP in {country}',
        yes: "{country}'s government debt rises above 150% of its GDP in at least one year between 2026 and the end of {year}.",
        no: "{country}'s government debt stays at or below 150% of its GDP in every year between 2026 and the end of {year}.",
        applies: [{ table: 'debt', above: 40, below: 150 }],
      },
      {
        id: 'cut',
        tone: 'good',
        title: '{country} brings its debt below 60% of GDP',
        yes: "{country}'s government debt falls below 60% of its GDP at some time between 2026 and the end of {year}, from above 90% in 2026.",
        no: "{country}'s government debt never falls below 60% of its GDP at any time between 2026 and the end of {year}, from above 90% in 2026.",
        applies: [{ table: 'debt', above: 90 }],
      },
    ],
  },
  {
    id: 'prices',
    name: 'Prices and jobs',
    tables: ['inflation', 'unemployment'],
    topic: { articles: ['Economy of {country}'], pattern: 'inflation|hyperinflation|deflation|devalu|currency|exchange rate|central bank|unemploy|jobless|labou?r market|cost of living|price controls|subsid|austerity' },
    apart: [['surge', 'tamed'], ['currency', 'tamed'], ['unemployment', 'jobs']],
    events: [
      {
        id: 'surge',
        tone: 'bad',
        title: 'Prices rise more than 50% in a year in {country}',
        yes: 'In {country}, consumer prices rise by more than 50% over one calendar year at some point between 2026 and the end of {year}, as the World Bank measures annual inflation.',
        no: 'In {country}, consumer prices never rise by more than 50% over one calendar year at any point between 2026 and the end of {year}, as the World Bank measures annual inflation.',
        applies: [{ table: 'inflation', below: 50 }],
      },
      {
        id: 'hyperinflation',
        tone: 'bad',
        title: 'Hyperinflation in {country}',
        yes: '{country} suffers hyperinflation between 2026 and the end of {year}: consumer prices rise by more than 50% in each of at least two consecutive months, the usual definition of hyperinflation.',
        no: '{country} never suffers hyperinflation between 2026 and the end of {year}: consumer prices never rise by more than 50% in each of two consecutive months.',
        applies: null,
        breaks: true,
      },
      {
        id: 'currency',
        tone: 'bad',
        title: "{country}'s currency loses half its value",
        yes: 'The currency of {country} loses at least half of its value against the US dollar within one calendar year, at some point between 2026 and the end of {year}.',
        no: 'The currency of {country} never loses at least half of its value against the US dollar within one calendar year, at any point between 2026 and the end of {year}.',
        applies: null,
      },
      {
        id: 'unemployment',
        tone: 'bad',
        title: 'A quarter of workers jobless in {country}',
        yes: 'The unemployment rate of {country} rises above 25% of the labour force for at least one full calendar year, at some point between 2026 and the end of {year}.',
        no: 'The unemployment rate of {country} never rises above 25% of the labour force for a full calendar year, at any point between 2026 and the end of {year}.',
        applies: [{ table: 'unemployment', below: 15 }],
      },
      {
        id: 'tamed',
        tone: 'good',
        title: 'Inflation tamed in {country}',
        yes: 'Annual consumer-price inflation in {country} stays below 5% for three calendar years in a row, the third of them ending before the end of {year}.',
        no: 'Annual consumer-price inflation in {country} never stays below 5% for three calendar years in a row, the third of them ending before the end of {year}.',
        applies: [{ table: 'inflation', above: 10 }],
      },
      {
        id: 'jobs',
        tone: 'good',
        title: 'Unemployment halves in {country}',
        yes: 'The unemployment rate of {country} falls to half of its 2024 level or less, for at least one full calendar year, between 2026 and the end of {year}.',
        no: 'The unemployment rate of {country} never falls to half of its 2024 level or less, for a full calendar year, between 2026 and the end of {year}.',
        applies: [{ table: 'unemployment', above: 8 }],
      },
    ],
  },
  {
    id: 'malaria',
    name: 'Malaria',
    tables: [],
    topic: { articles: ['Health in {country}'], pattern: 'malaria|mosquito|vector-borne|endemic|tropical disease|insecticide|bed ?net|dengue' },
    // Malaria named in passing (in history, or as rare) does not make a country one where malaria is fought.
    unless: {
      pattern: '(?:certified|declared|considered|achieved)(?![^.]*(?:provinces|regions|districts|areas))[^.]*(?:malaria-free|free of malaria)|was free of malaria|eradicated[^.]*malaria|malaria[^.]*(?:are|is) rare|neither disease is indigenous',
      article: 'Eradication of malaria',
    },
    apart: [['tenfold', 'resurgence'], ['free', 'resurgence']],
    events: [
      {
        id: 'free',
        tone: 'good',
        title: '{country} certified malaria-free',
        yes: 'The World Health Organization certifies {country} as malaria-free at some point between 2026 and the end of {year}.',
        no: 'The World Health Organization never certifies {country} as malaria-free at any point between 2026 and the end of {year}.',
        applies: [{ mentions: 'malaria' }],
      },
      {
        id: 'tenfold',
        tone: 'good',
        title: 'Malaria deaths fall tenfold in {country}',
        yes: 'Between 2026 and the end of {year}, the number of people who die of malaria each year in {country} falls to less than a tenth of its 2024 level, for at least one year.',
        no: 'Between 2026 and the end of {year}, the number of people who die of malaria each year in {country} never falls to less than a tenth of its 2024 level.',
        applies: [{ mentions: 'malaria' }],
      },
      {
        id: 'resurgence',
        tone: 'bad',
        title: 'Malaria resurges in {country}',
        yes: 'Between 2026 and the end of {year}, the number of malaria cases in {country} at least doubles from one year to the next, at least once.',
        no: 'Between 2026 and the end of {year}, the number of malaria cases in {country} never at least doubles from one year to the next.',
        applies: [{ mentions: 'malaria' }],
      },
    ],
  },
  {
    id: 'disease',
    name: 'HIV, tuberculosis and cholera',
    tables: ['hiv'],
    topic: { articles: ['Health in {country}'], pattern: '\\b(HIV|AIDS|antiretroviral|tuberculosis|TB|cholera|measles|vaccin\\w*|immuni[sz]ation|epidemic|outbreak|neglected tropical)' },
    apart: [['hiv-tenfold', 'hiv-rises'], ['tb-surges', 'tb-halves']],
    events: [
      {
        id: 'hiv-tenfold',
        tone: 'good',
        title: 'HIV deaths fall tenfold in {country}',
        yes: 'The yearly number of deaths from HIV/AIDS in {country} falls to a tenth or less of the figure in its latest estimate, in at least one year between 2026 and the end of {year}.',
        no: 'The yearly number of deaths from HIV/AIDS in {country} never falls to a tenth or less of the figure in its latest estimate, in any year between 2026 and the end of {year}.',
        applies: [{ table: 'hiv', above: 1 }],
      },
      {
        id: 'hiv-rises',
        tone: 'bad',
        title: 'HIV deaths rise again in {country}',
        yes: 'The yearly number of deaths from HIV/AIDS in {country} is, in at least one year between 2026 and the end of {year}, at least a quarter higher than the figure in its latest estimate.',
        no: 'The yearly number of deaths from HIV/AIDS in {country} is never, in any year between 2026 and the end of {year}, at least a quarter higher than the figure in its latest estimate.',
        applies: [{ table: 'hiv', above: 0.5 }],
      },
      {
        id: 'tb-surges',
        tone: 'bad',
        title: 'Tuberculosis surges in {country}',
        yes: 'The number of new tuberculosis cases a year per 100,000 people in {country} is, in at least one year between 2026 and the end of {year}, at least a quarter higher than in 2023.',
        no: 'The number of new tuberculosis cases a year per 100,000 people in {country} is never, in any year between 2026 and the end of {year}, at least a quarter higher than in 2023.',
        applies: [{ table: 'hiv', above: 0.5 }, { mentions: 'tuberculosis|\\bTB\\b' }],
      },
      {
        id: 'tb-halves',
        tone: 'good',
        title: 'Tuberculosis cases halve in {country}',
        yes: 'The number of new tuberculosis cases a year per 100,000 people in {country} falls to half of its 2023 rate or lower, in at least one year between 2026 and the end of {year}.',
        no: 'The number of new tuberculosis cases a year per 100,000 people in {country} never falls to half of its 2023 rate or lower, in any year between 2026 and the end of {year}.',
        applies: [{ table: 'hiv', above: 0.5 }, { mentions: 'tuberculosis|\\bTB\\b' }],
      },
      {
        id: 'cholera',
        tone: 'bad',
        title: 'Cholera epidemic in {country}',
        yes: '{country} has a cholera outbreak with at least 10,000 suspected cases, beginning in one year between 2026 and the end of {year}.',
        no: '{country} has no cholera outbreak with at least 10,000 suspected cases, beginning in any year between 2026 and the end of {year}.',
        applies: [{ mentions: 'cholera' }],
      },
    ],
  },
  {
    id: 'hunger',
    name: 'Hunger',
    tables: ['hunger-index', 'undernourished'],
    topic: { articles: ['Health in {country}', 'Agriculture in {country}'], pattern: 'hunger|famine|malnutrition|malnourish|undernourish|undernutrition|stunt|wasting|food (security|insecurity|shortage|crisis|aid|price|import)|nutrition|starv' },
    apart: [['alarming', 'low'], ['alarming', 'halved'], ['riots', 'low']],
    events: [
      {
        id: 'famine',
        tone: 'bad',
        title: 'Famine in {country}',
        yes: 'A famine, as the Integrated Food Security Phase Classification defines it (phase 5), is declared in at least one part of {country} at some time between 2026 and the end of {year}.',
        no: 'No famine, as the Integrated Food Security Phase Classification defines it (phase 5), is declared in any part of {country} at any time between 2026 and the end of {year}.',
        applies: [{ table: 'hunger-index', above: 20 }, { table: 'undernourished', above: 20 }],
        breaks: true,
      },
      {
        id: 'alarming',
        tone: 'bad',
        title: 'Hunger turns alarming in {country}',
        yes: "{country}'s score on the Global Hunger Index reaches 35 or more (the 'alarming' level) in a report published between 2026 and the end of {year}.",
        no: "{country}'s score on the Global Hunger Index does not reach 35 or more (the 'alarming' level) in any report published between 2026 and the end of {year}.",
        applies: [{ table: 'hunger-index', above: 10, below: 35 }],
      },
      {
        id: 'low',
        tone: 'good',
        title: 'Hunger falls to a low level in {country}',
        yes: "{country}'s score on the Global Hunger Index falls below 10 (the 'low' level) in a report published between 2026 and the end of {year}.",
        no: "{country}'s score on the Global Hunger Index does not fall below 10 (the 'low' level) in any report published between 2026 and the end of {year}.",
        applies: [{ table: 'hunger-index', above: 10 }],
      },
      {
        id: 'halved',
        tone: 'good',
        title: 'Undernourishment halved in {country}',
        yes: "The share of {country}'s population that is undernourished falls to less than half of its 2021 share at some time between 2026 and the end of {year}.",
        no: "The share of {country}'s population that is undernourished never falls to less than half of its 2021 share at any time between 2026 and the end of {year}.",
        applies: [{ table: 'undernourished', above: 10 }],
      },
      {
        id: 'riots',
        tone: 'bad',
        title: 'Food riots in {country}',
        yes: 'Riots or protests over the price or the lack of food kill at least ten people in {country} in a single year between 2026 and the end of {year}.',
        no: 'No riots or protests over the price or the lack of food kill ten or more people in {country} in a single year between 2026 and the end of {year}.',
        applies: [{ table: 'hunger-index', above: 10 }, { table: 'undernourished', above: 10 }],
      },
    ],
  },
  {
    id: 'migration',
    name: 'Migration',
    tables: ['refugees-hosted', 'refugees-origin', 'net-migration', 'immigrant-share'],
    topic: { articles: ['Immigration to {country}', 'Emigration from {country}'], pattern: 'refugee|asylum|net migration|emigra|exodus|influx|immigrants|migrant|displaced|diaspora|million (people|immigrants|refugees|migrants)' },
    apart: [['exodus', 'return'], ['drain', 'return']],
    events: [
      {
        id: 'exodus',
        tone: 'bad',
        title: 'Mass exodus from {country}',
        yes: 'At least a million people from {country} become refugees abroad, registered with the UN refugee agency, in one year between 2026 and the end of {year}.',
        no: 'Never, between 2026 and the end of {year}, do at least a million people from {country} become refugees abroad, registered with the UN refugee agency, in one year.',
        applies: null,
      },
      {
        id: 'refugees',
        tone: 'bad',
        title: 'Refugee crisis in {country}',
        yes: '{country} hosts at least a million more refugees at some point between 2026 and the end of {year} than it hosts in 2025.',
        no: '{country} never hosts, at any point between 2026 and the end of {year}, at least a million more refugees than it hosts in 2025.',
        applies: [{ table: 'refugees-hosted', above: 100_000 }, { table: 'refugees-origin', above: 100_000 }],
      },
      {
        id: 'drain',
        tone: 'bad',
        title: 'More than 1% of people leave {country} in a year',
        yes: 'In at least one year between 2026 and the end of {year}, more than 1% of the population of {country} leaves the country on net.',
        no: 'In no year between 2026 and the end of {year} does more than 1% of the population of {country} leave the country on net.',
        applies: null,
      },
      {
        id: 'return',
        tone: 'good',
        title: 'Refugees from {country} go home',
        yes: 'The number of UN-registered refugees from {country} living abroad falls below half of its 2024 level at some time between 2026 and the end of {year}.',
        no: 'The number of UN-registered refugees from {country} living abroad never falls below half of its 2024 level at any time between 2026 and the end of {year}.',
        applies: [{ table: 'refugees-origin', above: 100_000 }],
      },
    ],
  },
  {
    id: 'access',
    name: 'Power and the internet',
    tables: ['electricity', 'internet', 'power-mix', 'co2-change'],
    topic: { articles: ['Energy in {country}'], pattern: 'blackout|power cut|load[- ]?shedding|electricity (access|shortage|supply|demand)|electrification|grid|coal|phase[- ]?out|renewable|solar|wind|hydro|nuclear|import(s|ed)? (of )?(oil|gas|electricity)|energy (security|crisis|poverty)|clean cooking|firewood|biomass' },
    apart: [['electricity', 'blackouts']],
    events: [
      {
        id: 'electricity',
        tone: 'good',
        title: 'Electricity reaches almost everyone in {country}',
        yes: '{country} reaches electricity access for at least 99% of its population, for the first time, between 2026 and the end of {year}.',
        no: '{country} does not reach electricity access for at least 99% of its population between 2026 and the end of {year}.',
        applies: [{ table: 'electricity', below: 95 }],
      },
      {
        id: 'blackouts',
        tone: 'bad',
        title: 'Blackouts lasting weeks in {country}',
        yes: '{country} suffers nationwide scheduled power cuts of at least eight hours a day for at least four weeks in a row, starting between 2026 and the end of {year}.',
        no: '{country} does not suffer nationwide scheduled power cuts of at least eight hours a day for at least four weeks in a row, starting between 2026 and the end of {year}.',
        applies: null,
      },
      {
        id: 'coal',
        tone: 'good',
        title: '{country} stops burning coal for electricity',
        yes: "Coal generates less than 1% of {country}'s electricity over a full calendar year, for the first time, between 2026 and the end of {year}.",
        no: "Coal does not generate less than 1% of {country}'s electricity over any full calendar year between 2026 and the end of {year}.",
        applies: [{ table: 'power-mix', above: 5 }],
      },
      {
        id: 'shutdown',
        tone: 'bad',
        title: 'Internet shutdown in {country}',
        yes: 'The government of {country} cuts off internet access nationwide for at least seven days in a row, starting between 2026 and the end of {year}.',
        no: 'The government of {country} does not cut off internet access nationwide for at least seven days in a row, starting between 2026 and the end of {year}.',
        applies: null,
      },
      {
        id: 'online',
        tone: 'good',
        title: 'Most of {country} gets online',
        yes: "At least 80% of {country}'s population uses the internet, for the first time, between 2026 and the end of {year}.",
        no: "Less than 80% of {country}'s population uses the internet in every year between 2026 and the end of {year}.",
        applies: [{ table: 'internet', below: 60 }],
      },
      {
        id: 'emissions',
        tone: 'good',
        title: 'Emissions fall by a third in {country}',
        yes: "{country}'s fossil CO2 emissions fall to at least a third below their 2023 level in one year between 2026 and the end of {year}.",
        no: "{country}'s fossil CO2 emissions do not fall to at least a third below their 2023 level in any year between 2026 and the end of {year}.",
        applies: [{ table: 'co2-change' }],
      },
    ],
  },
  {
    id: 'rule',
    name: 'Rule',
    // The Democracy Index row (`democracy`) is the same line as `freedom`; it is sent once.
    tables: ['corruption', 'press-freedom', 'democracy'],
    topic: { articles: ['Politics of {country}'], pattern: 'coup|junta|corrupt|bribe|scandal|impeach|no.confidence|protest|journalist|press freedom|censor|backslid|authoritarian|democra|state of emergency|martial law|term limit' },
    apart: [['suspended', 'democracy'], ['press', 'democracy']],
    events: [
      {
        id: 'coup',
        tone: 'bad',
        title: 'Military coup in {country}',
        yes: 'In {country}, the armed forces or a group of officers overthrow or force out the head of state or government by force or the threat of force, at some point between 2026 and the end of {year}.',
        no: 'In {country}, the armed forces or a group of officers do not overthrow or force out the head of state or government by force or the threat of force at any point between 2026 and the end of {year}.',
        applies: [{ table: 'corruption', below: 50 }],
        breaks: true,
      },
      {
        id: 'suspended',
        tone: 'bad',
        title: 'Democracy suspended in {country}',
        yes: 'In {country}, elections or the constitution are suspended, or the sitting government stays in power past its legal term, for at least a year, starting between 2026 and the end of {year}.',
        no: 'In {country}, elections and the constitution are not suspended, and the sitting government does not stay in power past its legal term, for a year or more starting between 2026 and the end of {year}.',
        applies: [{ table: 'democracy', above: 4 }],
      },
      {
        id: 'press',
        tone: 'bad',
        title: 'Press freedom collapses in {country}',
        yes: "{country}'s score in the Reporters Without Borders World Press Freedom Index falls by at least 15 points, from its 2026 edition score to the edition published in {year} or earlier.",
        no: "{country}'s score in the Reporters Without Borders World Press Freedom Index does not fall by at least 15 points, from its 2026 edition score to the edition published in {year} or earlier.",
        applies: [{ table: 'press-freedom', below: 121 }],
      },
      {
        id: 'clean',
        tone: 'good',
        title: 'Corruption falls sharply in {country}',
        yes: "{country}'s score in the Transparency International Corruption Perceptions Index rises by at least 10 points, from its 2025 score to the edition published in {year} or earlier.",
        no: "{country}'s score in the Transparency International Corruption Perceptions Index does not rise by at least 10 points, from its 2025 score to the edition published in {year} or earlier.",
        applies: [{ table: 'corruption', below: 60 }],
      },
      {
        id: 'democracy',
        tone: 'good',
        title: '{country} becomes a full democracy',
        yes: '{country} is classed as a full democracy in an edition of the Economist Intelligence Unit Democracy Index published between 2026 and the end of {year}.',
        no: '{country} is not classed as a full democracy in any edition of the Economist Intelligence Unit Democracy Index published between 2026 and the end of {year}.',
        applies: [{ table: 'democracy', above: 6, below: 8 }],
      },
    ],
  },
  {
    id: 'school',
    name: 'School',
    tables: ['education-index', 'youth-literacy', 'tertiary'],
    topic: { articles: ['Education in {country}'], pattern: 'literacy|enrol|school|dropout|out of school|PISA|compulsory|universit|teacher|strike|girls' },
    events: [
      {
        id: 'closed',
        tone: 'bad',
        title: 'Schools shut for a year in {country}',
        yes: "Schools in {country} are closed to most pupils for a full school year or more, through war, state breakdown, a government ban or a teachers' strike, starting at some time between 2026 and the end of {year}.",
        no: "Schools in {country} are never closed to most pupils for a full school year or more, through war, state breakdown, a government ban or a teachers' strike, starting at any time between 2026 and the end of {year}.",
        applies: null,
      },
      {
        id: 'literacy',
        tone: 'good',
        title: 'Every young person in {country} can read',
        yes: 'At least 99% of people aged 15 to 24 in {country} can read and write, for the first time, at some time between 2026 and the end of {year}.',
        no: 'Fewer than 99% of people aged 15 to 24 in {country} can read and write at every time between 2026 and the end of {year}.',
        applies: [{ table: 'youth-literacy', below: 95 }],
      },
      {
        id: 'index',
        tone: 'good',
        title: '{country} becomes a well-schooled country',
        yes: "The UNDP Education Index of {country} rises to 0.8 or more for the first time at some time between 2026 and the end of {year}.",
        no: "The UNDP Education Index of {country} never rises to 0.8 or more at any time between 2026 and the end of {year}.",
        applies: [{ table: 'education-index', below: 0.8 }],
      },
      {
        id: 'graduates',
        tone: 'good',
        title: 'Universities expand in {country}',
        yes: 'The share of adults in {country} with a tertiary degree rises to at least 30% for the first time at some time between 2026 and the end of {year}.',
        no: 'The share of adults in {country} with a tertiary degree never rises to 30% or more at any time between 2026 and the end of {year}.',
        applies: [{ table: 'tertiary', below: 30 }],
      },
    ],
  },
  // Crime and the local climate: the kinds research/v0.5/news-sources.md found a table for in every country.
  {
    id: 'crime',
    name: 'Crime',
    tables: ['organized-crime', 'homicide'],
    topic: { articles: ['Organized crime in {country}', 'Organised crime in {country}', 'Crime in {country}'], pattern: 'cartel|mafia|gang|organi[sz]ed crime|drug|traffick|homicide|murder|kidnap|extortion|cocaine|violence|territor' },
    apart: [['murders-double', 'murders-halve'], ['takeover', 'murders-halve']],
    events: [
      {
        id: 'takeover',
        tone: 'bad',
        title: 'Gangs take ground from the state in {country}',
        yes: 'In {country}, criminal groups (cartels, mafias or gangs) take control of a city, district or region, so that the police and the army cannot enter it for at least a year, starting at some time between 2026 and the end of {year}.',
        no: 'In {country}, no criminal group (cartel, mafia or gang) takes control of a city, district or region so that the police and the army cannot enter it for a year or more, starting at any time between 2026 and the end of {year}.',
        applies: [{ table: 'organized-crime' }],
      },
      {
        id: 'murders-double',
        tone: 'bad',
        title: 'Murders double in {country}',
        yes: "The yearly rate of intentional homicide in {country} reaches at least twice the rate of its latest row in Wikipedia's list of countries by intentional homicide rate, in one year between 2026 and the end of {year}.",
        no: "The yearly rate of intentional homicide in {country} never reaches twice the rate of its latest row in Wikipedia's list of countries by intentional homicide rate, in any year between 2026 and the end of {year}.",
        applies: [{ table: 'homicide' }],
      },
      {
        id: 'murders-halve',
        tone: 'good',
        title: 'Murders halve in {country}',
        yes: "The yearly rate of intentional homicide in {country} falls below half the rate of its latest row in Wikipedia's list of countries by intentional homicide rate, in one year between 2026 and the end of {year}.",
        no: "The yearly rate of intentional homicide in {country} never falls below half the rate of its latest row in Wikipedia's list of countries by intentional homicide rate, in any year between 2026 and the end of {year}.",
        applies: [{ table: 'homicide', above: 5 }],
      },
    ],
  },
  {
    id: 'climate',
    name: 'Heat, water and floods',
    tables: ['water-stress', 'temperature', 'disaster-risk'],
    topic: { articles: ['Climate change in {country}', 'Climate of {country}'], pattern: 'heat|drought|flood|sea level|water|desert|rainfall|temperature|storm|cyclone|hurricane|wildfire|fire|crop|harvest|glacier|displace|migra|uninhabit' },
    events: [
      {
        id: 'heatwave',
        tone: 'bad',
        title: 'Deadly heatwave in {country}',
        yes: 'Heat kills at least 1,000 people in {country} within one year, at some time between 2026 and the end of {year}.',
        no: 'Heat never kills 1,000 or more people in {country} within one year, at any time between 2026 and the end of {year}.',
        applies: null,
      },
      {
        id: 'displaced',
        tone: 'bad',
        title: 'A million people flee floods, storms or drought in {country}',
        yes: 'Floods, storms or drought force at least a million people in {country} from their homes within one year, at some time between 2026 and the end of {year}.',
        no: 'Floods, storms or drought never force a million or more people in {country} from their homes within one year, at any time between 2026 and the end of {year}.',
        applies: null,
      },
      {
        id: 'dry',
        tone: 'bad',
        title: 'Taps run dry in a city of {country}',
        yes: 'A city of at least a million people in {country} rations or cuts its piped water for lack of water for at least a month, starting at some time between 2026 and the end of {year}.',
        no: 'No city of a million people or more in {country} rations or cuts its piped water for lack of water for a month or more, starting at any time between 2026 and the end of {year}.',
        applies: [{ table: 'water-stress', above: 20 }],
      },
      {
        id: 'unlivable',
        tone: 'bad',
        title: 'Part of {country} becomes unlivable',
        yes: 'By the end of {year}, at least 1% of the people of {country} have left their homes for good, since 2026, because heat, drought, floods or the rising sea made the place where they lived unlivable.',
        no: 'By the end of {year}, fewer than 1% of the people of {country} have left their homes for good, since 2026, because heat, drought, floods or the rising sea made the place where they lived unlivable.',
        applies: null,
      },
    ],
  },
]

/** A country's own struggle: a local event that only it has, with the sentences of Wikipedia that ground it. */
export type Struggle = { id: string; tone: LocalTone; title: string; yes: string; no: string; breaks: boolean; quotes: Quote[] }
export type StrugglesFile = { proposedBy: string; reviewedBy: string | null; date: string | null; countries: { iso3: string; struggles: Struggle[] }[]; dropped: string[] }
export const struggles = strugglesData as StrugglesFile
export const ownFamily: LocalFamily = { id: 'own', name: 'Its own struggles', tables: [], topic: null, events: [] }
export const strugglesOf = ({ iso3 }: { iso3: string }): Struggle[] => struggles.countries.find((entry) => entry.iso3 === iso3)?.struggles ?? []

/** Every pair of opposite local events among these ids, each pair once. */
export const apartPairs = ({ ids }: { ids: string[] }): [string, string][] => {
  const known = new Set(ids)
  return ids.flatMap((id) => {
    const parts = localParts({ id: id })
    if (parts === null) return []
    const family = localFamilies.find((entry) => entry.id === parts.family)
    return (family?.apart ?? [])
      .filter(([first]) => first === parts.event)
      .map(([, second]) => localItemId({ family: parts.family, event: second, iso3: parts.iso3 }))
      .filter((other) => known.has(other))
      .map((other): [string, string] => [id, other])
  })
}

export const localItemId = ({ family, event, iso3 }: { family: string; event: string; iso3: string }): string => `local:${family}:${event}:${iso3}`
export const localParts = ({ id }: { id: string }): { family: string; event: string; iso3: string } | null => {
  const [kind, family, event, iso3] = id.split(':')
  return kind === 'local' && family !== undefined && event !== undefined && iso3 !== undefined ? { family: family, event: event, iso3: iso3 } : null
}
export const localEventOf = ({ id }: { id: string }): { family: LocalFamily; event: LocalEvent; iso3: string } | null => {
  const parts = localParts({ id: id })
  if (parts?.family === ownFamily.id) {
    const struggle = strugglesOf({ iso3: parts.iso3 }).find((entry) => entry.id === parts.event)
    return struggle === undefined ? null : { family: ownFamily, event: { id: struggle.id, tone: struggle.tone, title: struggle.title, yes: struggle.yes, no: struggle.no, applies: null, breaks: struggle.breaks }, iso3: parts.iso3 }
  }
  const family = localFamilies.find((entry) => entry.id === parts?.family)
  const event = family?.events.find((entry) => entry.id === parts?.event)
  return parts === null || family === undefined || event === undefined ? null : { family: family, event: event, iso3: parts.iso3 }
}

/** A statement with its country and its date filled in, ending as a sentence. */
export const fillLocal = ({ text, country, year, by, before }: { text: string; country: string; year: number; by: string; before: string }): string => {
  const filled = text.replaceAll('{country}', country).replaceAll('{year}', String(year)).replaceAll('{by}', by).replaceAll('{before}', before).trim()
  return /[.!?]$/.test(filled) ? filled : `${filled}.`
}

/** Whether an event needs the sentences of its family's article to know where it is asked. */
export const needsSentences = ({ event }: { event: LocalEvent }): boolean => (event.applies ?? []).some((rule) => 'mentions' in rule)

/** Whether an event is asked for a country, by its rows and the sentences quoted for it (null: not read). */
export function appliesTo({ event, iso3, rows, sentences }: { event: LocalEvent; iso3: string; rows: CountryRow[]; sentences: string[] | null }): boolean {
  if (event.applies === null) return true
  return event.applies.some((rule) => {
    if ('mentions' in rule) return sentences !== null && sentences.some((sentence) => new RegExp(rule.mentions, 'i').test(sentence))
    const values = rows.filter((row) => row.iso3 === iso3 && row.table === rule.table && row.value !== null).map((row) => row.value as number)
    return values.some((value) => (rule.above === undefined || value >= rule.above) && (rule.below === undefined || value < rule.below))
  })
}

/** The name Wikipedia's titles use where the short name shown differs ("Health in the Democratic Republic of the Congo"). */
const titleNames: Record<string, string> = {
  'DR Congo': 'Democratic Republic of the Congo',
  Congo: 'Republic of the Congo',
  Czechia: 'Czech Republic',
  Macedonia: 'North Macedonia',
  eSwatini: 'Eswatini',
  'Timor-Leste': 'East Timor',
  "Côte d'Ivoire": 'Ivory Coast',
  Palestine: 'State of Palestine',
}

/** The topic articles of a family for a country, in the forms Wikipedia may title them ("Economy of the United States"). */
export const topicTitles = ({ articles, country }: { articles: string[]; country: string }): string[] => {
  const names = [...new Set([titleNames[country] ?? country, country])]
  return articles.flatMap((article) => names.flatMap((name) => [article.replace('{country}', name), article.replace('{country}', `the ${name}`)]))
}
