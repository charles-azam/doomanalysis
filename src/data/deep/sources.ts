import type { WikiSource } from '../../model/chain.ts'

/**
 * The Wikipedia lists the deep futures are read from, each pinned to the revision read. `npm run catalogue` reads
 * them at these revisions; `npm run facts` says when a newer one exists. To move to a newer revision, change it
 * here and run the catalogue again.
 */
export const deepSources = {
  technologies: { article: 'List of emerging technologies', revision: 1388476116, date: '2026-11-28' },
  deaths: { article: 'List of causes of death by rate', revision: 1386229445, date: '2026-11-17' },
  eradication: { article: 'Eradication of infectious diseases', revision: 1388360981, date: '2026-11-27' },
  disputes: { article: 'List of territorial disputes', revision: 1388025358, date: '2026-11-26' },
  borders: { article: 'List of countries and territories by number of land borders', revision: 1385962351, date: '2026-11-16' },
  trade: { article: 'List of countries by leading trade partners', revision: 1376902141, date: '2026-09-26' },
  union: { article: 'Member state of the European Union', revision: 1389630511, date: '2026-12-04' },
  alliances: { article: 'List of military alliances', revision: 1384731810, date: '2026-11-09' },
  tipping: { article: 'Tipping points in the climate system', revision: 1388785217, date: '2026-11-30' },
  research: { article: 'List of sovereign states by research and development spending', revision: 1380048726, date: '2026-10-13' },
  nuclear: { article: 'List of states with nuclear weapons', revision: 1388474361, date: '2026-11-28' },
} satisfies Record<string, WikiSource>

/** The table headers read, exactly as the article text has them. */
export const deepHeaders = {
  borders: 'Country or territory (Territories without full sovereignty in italics) | Total length of land borders | No. of distinct land borders | No. of distinct land neighbours | Land border neighboursand border length (Territories without full sovereignty in italics) (#) = No. of distinct land boundaries with that country or territory',
  union: 'Member state | ISO | Accession | Population | Area(km2) | Largestcity | GDP(US$ M) | GDP (PPP)per cap. | Currency | Gini | HDI | MEPs | Officiallanguages',
  research: 'Country | R&D spending (billions) | Global share | R&D spending per capita',
  nuclear: 'Country | Warheads | First test | Thermo-nuclear power? | NPT status | CTBT status | Delivery method | Tests',
}

/** The causes of death left out of the diseases: the injuries, which no cure ends. */
export const notDiseases = /^III\. /

/** A cause of death below this rate (deaths per 100,000 people a year) is not asked about. */
export const smallestDeathRate = 0.5

/** A country holding at least this share of a supply is the one that can stop selling it. */
export const cutShare = 0.5
