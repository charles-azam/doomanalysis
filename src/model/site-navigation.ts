import { headings } from './subjects.ts'

/** The three words of the menu: what could happen, what is, and how it is known. A country has one page, which holds both its past and its future; the map leads to it. */
export const sections = [
  { key: 'future', title: 'The future', href: '/' },
  { key: 'today', title: 'The world today', href: '/today/' },
  { key: 'method', title: 'Method', href: '/method/' },
] as const
export type Section = (typeof sections)[number]['key']

/** The pages of the future, in the line under the menu. `terms` find them in the search. */
export const futurePages = [
  { key: 'focus', title: 'One future', href: '/century/focus/', terms: 'one future timeline events year by year play another how the wars of today end Ukraine Russia Sudan ceasefire' },
  { key: 'ai', title: 'AI and jobs', href: '/century/ai/', terms: 'AI artificial intelligence jobs work unemployment office white collar 2028 2031 2036 two five ten years taxes coup revolution elites graduates' },
] as const

/** Which of the three words a page stands under. The 404 page stands under none. */
export function sectionAt({ path }: { path: string }): Section | undefined {
  const [first] = path.split('/').filter((part) => part !== '')
  if (first === undefined || first === 'century') return 'future'
  if (first === 'method') return first
  return ['today', 'countries', 'world', 'economy', 'industries', 'planet', 'societies', 'technologies'].includes(first) ? 'today' : undefined
}
/** The links to every subject, for the search. */
export const subjectPages = headings.flatMap((heading) => heading.subjects.map((subject) => ({ title: subject.title, href: subject.pages[0].href, terms: `${subject.terms} ${heading.title}` })))
