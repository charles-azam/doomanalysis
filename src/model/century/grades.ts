/** How life is in a country: the grades of its life score (score.ts). */
export const grades = [
  { from: 0.8, name: 'Great', color: '#2f6fbf' },
  { from: 0.65, name: 'Good', color: '#8db8ea' },
  { from: 0.5, name: 'Fair', color: '#efe0b9' },
  { from: 0.35, name: 'Hard', color: '#e39a6a' },
  { from: -1, name: 'Harsh', color: '#a8322c' },
] as const
export const measures = [
  { key: 'health', name: 'Health', short: 'would live to 70', text: 'Newborns who would reach 70' },
  { key: 'safety', name: 'Safety', short: 'feel safe at night', text: 'People who feel safe walking alone after dark, fewer in war. A survey counts for less where people cannot speak freely' },
  { key: 'comfort', name: 'Comfort', short: 'live on over $20 a day', text: 'People with more than $20 a day, 2021 prices' },
  { key: 'surroundings', name: 'Surroundings', short: 'clean air, no extreme heat', text: 'People breathing air under 35 µg/m³ of fine dust, where the year averages below 29 °C' },
  { key: 'law', name: 'Law', short: 'rule of law, an index', text: 'V-Dem’s index of the rule of law' },
  { key: 'liberty', name: 'Liberties', short: 'freedoms, an index', text: 'V-Dem’s indices of the civil liberties of women, freedom from forced labour included, and of everyone' },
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
