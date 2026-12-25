import { firstYear } from './metrics.ts'

/** Where a long series changes territory or method, from the special notes of the World Bank's country metadata.
 * `until`: the last year the note concerns. `codes`: the measures it concerns, when it names some. */
type Break = { id: string; text: string; until?: number; codes?: RegExp }
const accounts = /^(total:)?(NY\.GDP|NV\.|NE\.)/
export const breaks: Break[] = [
  {
    id: 'DEU',
    text: 'GDP before 1991 follows the growth rates of West Germany, back from the first figure for the unified country',
    until: 1990,
    codes: /^(total:)?NY\.GDP/,
  },
  { id: 'IDN', text: 'Includes Timor-Leste through 1999 unless noted', until: 1999 },
  {
    id: 'SRB',
    text: 'Some series include Montenegro through 2005. Most leave out Kosovo from 1999',
    until: 2005,
  },
  { id: 'MNE', text: 'Independent since June 2006. Some earlier figures are counted with Serbia', until: 2005 },
  { id: 'MDA', text: 'Without Transnistria' },
  { id: 'GEO', text: 'Mostly without Abkhazia and South Ossetia. Small areas of both are included before 2008 or 2009' },
  { id: 'CHN', text: 'Without Hong Kong, Macao and Taiwan unless noted' },
  {
    id: 'VEN',
    text: 'National accounts through 2014 come from the central bank, later ones from IMF estimates',
    codes: accounts,
  },
  {
    id: 'MLT',
    text: 'National accounts before 1995 come from the United Nations, later ones from Eurostat',
    until: 1994,
    codes: accounts,
  },
]
export const breakSource = ({ id }: { id: string }) =>
  'https://api.worldbank.org/v2/sources/2/country/' + id + '/metadata?format=json'

/** The notes that concern the years a chart draws, from `from` on. */
export function breaksFor({ id, code, from }: { id: string; code: string; from: number }) {
  return breaks.filter(
    (note) => note.id === id && (!note.codes || note.codes.test(code)) && from <= (note.until ?? firstYear),
  )
}
