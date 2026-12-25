import type { Figures } from './life.ts'
import type { Setup } from './setup.ts'

/** Where a figure beside an entry comes from: what was measured in the country before the record begins, by whom, and what the page does with it. */
export type Base = { text: string; source: { title: string; url: string } }
const later = 'The years after 2025 are computed.'
export function baseOf({ figure, iso3, setup, now }: { figure: keyof Figures; iso3: string; setup: Setup; /** The figure on the page in 2025. */ now: number }): Base | null {
  const entry = setup.start.countries.find((country) => country.iso3 === iso3)
  if (entry === undefined) return null
  const gap = (what: string): string | null => setup.start.filled.find((filled) => filled.what === what && filled.places.includes(iso3))?.how ?? null
  const hundred = (share: number): number => Math.round(share * 100)
  switch (figure) {
    case 'safe': {
      const how = gap('feelSafe'), source = { title: 'United Nations, indicator 16.1.4', url: 'https://unstats.un.org/sdgs/dataportal/database' }
      if (how !== null || entry.feelSafe === undefined || entry.feelSafe === null) return { text: `No survey has asked people here whether they feel safe walking alone at night. The ${hundred(now)} in 100 of 2025 is worked out from the number of murders${entry.civil > 0 || entry.interstate > 0 ? ' and lowered for the fighting' : ''}. ${later}`, source: { title: 'Homicides, World Bank', url: 'https://data.worldbank.org/indicator/VC.IHR.PSRC.P5' } }
      const asked = hundred(entry.feelSafe), here = hundred(now), fighting = entry.civil > 0 || entry.interstate > 0
      const why = here >= asked ? '' : ` Here it is ${here} for 2025, lower ${[...(fighting ? ['for the fighting'] : []), ...(entry.libdem < 0.2 ? ['because people cannot answer freely'] : [])].join(' and ') || 'by a rounding'}.`
      return { text: `In the latest United Nations survey ${asked} adults in 100 said that they felt safe walking alone at night where they live.${why} ${later}`, source: source }
    }
    case 'income': return { text: `Half of the people live on less than this in a day, in dollars that buy the same everywhere. In 2025 it was $${now < 10 ? now.toFixed(1) : Math.round(now)}${gap('median') === null ? '' : `, set by the countries nearest in income (${/survey of \d{4}/.exec(gap('median') ?? '')?.[0] ?? 'there was no recent survey'})`}. ${later}`, source: { title: 'Poverty and Inequality Platform, World Bank', url: 'https://pip.worldbank.org/' } }
    case 'life': return { text: `How long a child born in the year would live if nothing changed after. In 2025 it was ${now.toFixed(1)} years. ${later}`, source: { title: 'World Population Prospects 2024, United Nations', url: 'https://population.un.org/wpp/' } }
    case 'air': return { text: `The share of the people who breathe less than 35 micrograms of fine dust in a cubic metre and do not live in extreme heat. In 2025 it was ${hundred(now)} in 100${gap('cleanAir') === null ? '' : ', worked out from the average air of the country'}. ${later}`, source: { title: 'Fine particles, World Bank', url: 'https://data.worldbank.org/indicator/EN.ATM.PM25.MC.T1.ZS' } }
  }
}
