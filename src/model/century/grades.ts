/** How life is in a country: the grades of its life score (score.ts). */
export const grades = [
  { from: 0.8, name: 'Great', color: '#2f6fbf' },
  { from: 0.65, name: 'Good', color: '#8db8ea' },
  { from: 0.5, name: 'Fair', color: '#efe0b9' },
  { from: 0.35, name: 'Hard', color: '#e39a6a' },
  { from: -1, name: 'Harsh', color: '#a8322c' },
] as const
/** What $20 at the prices of 2021, the line of the data, is at those of November 2026: consumer prices in the United States went from 271.0 to 336.0 (Federal Reserve Bank of Minneapolis, Bureau of Labor Statistics). */
export const lineToday = Math.round((20 * 336.04) / 271)
/** The six parts of the score: the few words beside a figure, what a figure of 100 would mean, and how it is measured. */
export const measures = [
  { key: 'health', name: 'Health', short: 'would live to 70', text: 'Of 100 newborns, how many would live to 70 at the death rates of the year.', how: 'From life expectancy. It falls with wars, epidemics and hunger.', source: { name: 'United Nations', url: 'https://population.un.org/wpp/' } },
  { key: 'safety', name: 'Safety', short: 'feel safe at night', text: 'Of 100 people, how many feel safe walking alone at night where they live.', how: 'From surveys. Where nobody asked, or where people cannot speak freely, murders answer in their place. War lowers it.', source: { name: 'United Nations', url: 'https://unstats.un.org/sdgs/dataportal/' } },
  { key: 'comfort', name: 'Comfort', short: `live on over $${lineToday} a day`, text: `Of 100 people, how many live on more than $${lineToday} a day.`, how: `What $${lineToday} buys in the United States at the prices of November 2026, for each member of a household, in every country. In the data it is $20 at the prices of 2021.`, source: { name: 'World Bank', url: 'https://pip.worldbank.org/' } },
  { key: 'surroundings', name: 'Surroundings', short: 'clean air, no extreme heat', text: 'Of 100 people, how many have air that is clean enough and no extreme heat.', how: 'Air under 35 µg of fine dust in a cubic metre, the first target of the World Health Organization, where the year averages under 29 °C.', source: { name: 'World Bank', url: 'https://data.worldbank.org/indicator/EN.ATM.PM25.MC.ZS' } },
  { key: 'law', name: 'Law', short: 'the same for all', text: 'Whether laws are public, the same for all, and bind those who govern.', how: 'An index from the answers of several experts on each country. It says how laws are applied, not whether they are just.', source: { name: 'V-Dem', url: 'https://www.v-dem.net/data/the-v-dem-dataset/' } },
  { key: 'liberty', name: 'Liberties', short: 'to speak, believe and move', text: 'Freedom to speak, believe, move and own, and safety from the state.', how: 'The same experts, for everyone and for women apart. Where rulers take freedoms away in the name of religion, party or nation, it falls.', source: { name: 'V-Dem', url: 'https://www.v-dem.net/data/the-v-dem-dataset/' } },
] as const
/** The colour of a country whose record has broken off, on every picture and on the spine of the book: civilisation has ended. */
export const blank = '#161513'
export const gradeOf = ({ share }: { share: number }): number => grades.findIndex((grade) => share >= grade.from)
/** How far a score has to be past the edge of a grade before a life that is followed from year to year is given another word. */
const past = 0.02
/** The grade of each year of one country, one after another: a score that moves about the edge of two grades keeps the word it had. */
export function gradesAlong({ shares }: { shares: readonly number[] }): number[] {
  let held = -1
  return shares.map((share) => {
    const now = gradeOf({ share: share })
    // A lower place in the list is a better grade: a worse one is given once the score is well under the edge of the old one, a better one once it is well over the edge of its own.
    if (held < 0 || (now > held && share < grades[held].from - past) || (now < held && gradeOf({ share: share - past }) < held)) held = now
    return held
  })
}
