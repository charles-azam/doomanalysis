import { directory, industryNames, otherNames, type Directory, type Section } from '../data/atlas/directory.ts'
import { selectedYear, sharedMap, positionSuffix } from './atlas-period.ts'
import { topicDate } from './atlas-search-dates.ts'
import { countryPath } from './country-path.ts'
import { sections } from './site-navigation.ts'
import { chapterPath, chapters, chapterTitle, type Chapter } from './atlas-sections.ts'
import { pageTitle } from './page-title.ts'
import { subjectAt } from './subjects.ts'
import { dividesPath, type SearchPage } from './century/divides.ts'

export type NamedPlace = { id: string; name: string }
export type SearchContext = { section: Section; id: string; countries: NamedPlace[] }
/** A history of the century written by hand: where it opens, the country of its narrator, what it is, and the words that find it. */
export type SearchBook = { title: string; href: string; iso3: string; kind: string; words: string }
const routes = {
  world: ['/world/', 'Statistics since 1960'],
  profile: ['/economy/profile/', pageTitle({ path: '/economy/profile/' })],
  dependencies: ['/economy/dependencies/', pageTitle({ path: '/economy/dependencies/' })],
  trade: ['/economy/', pageTitle({ path: '/economy/' })],
  industry: ['/industries/', 'Industry'],
  future: ['/', 'The future'],
  country: ['/today/', 'Past and future'],
}
function isChapter(key: Section): key is Chapter {
  return Object.hasOwn(chapters, key)
}
export const titleFor = (key: Section) => (isChapter(key) ? chapterTitle(key) : routes[key][1])
function words(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
const small = ['in', 'of', 'the', 'for', 'between', 'and', 'vs', 'with', 'to', 'by', 'from', 'per']
/** A title as a search for it reads, without its small words. */
const phraseOf = (title: string) =>
  words(title)
    .split(' ')
    .filter((word) => !small.includes(word))
    .join(' ')
const placeAliases: Record<string, string[]> = {
  USA: ['US', 'USA', 'America', 'United States of America'],
  GBR: ['UK', 'Britain', 'Great Britain'],
  TUR: ['Turkey', 'Türkiye'],
  ARE: ['UAE'],
  KOR: ['South Korea'],
  PRK: ['North Korea'],
  IRN: ['Iran'],
  EGY: ['Egypt'],
  RUS: ['Russia'],
  VNM: ['Vietnam'],
  CIV: ['Ivory Coast'],
  CHN: ['China'],
  VEN: ['Venezuela'],
  COD: ['DR Congo', 'Democratic Republic of the Congo'],
  CZE: ['Czech Republic'],
  CHE: ['Swiss'],
  LBN: ['Lebanese'],
  FRA: ['French'],
  NLD: ['Netherlands'],
  NOR: ['Norwegian'],
}
/** The names of a page: the pages of industry share one section, so each has its own. */
const namesOf = ({ key, target }: { key: Section; target: string }) =>
  key === 'industry' ? (industryNames[target] ?? []) : [titleFor(key), ...(otherNames[key] ?? [])]
const subjectTerms = (key: Section) => (isChapter(key) ? (subjectAt({ path: chapterPath({ key }) })?.subject.terms ?? '') : '')
function entryOf({ key, row: [title, target, alias = '', place] }: { key: Section; row: Directory[Section][number] }) {
  const called = namesOf({ key, target })
  return {
    key,
    title,
    target,
    place,
    heading: words(title),
    category: words(titleFor(key)),
    names: called.map(phraseOf),
    corpus: words([alias, isChapter(key) ? chapters[key][0] : '', ...called, subjectTerms(key), place ?? ''].join(' ')),
  }
}
const entries = (Object.keys(directory) as Section[]).flatMap((key) => directory[key].map((row) => entryOf({ key, row })))
type Entry = ReturnType<typeof entryOf>
type CountryTerm = { id: string; text: string }
function countryMatcher(countries: NamedPlace[]) {
  return countries
    .flatMap(({ id, name }) => [name, ...(placeAliases[id] ?? [])].map((label) => ({ id, text: words(label) })))
    .filter((t) => t.text)
    .sort((a, b) => b.text.length - a.text.length)
}
function mentions({ input, labels, names }: { input: string; labels: CountryTerm[]; names: Map<string, string> }) {
  // Always take the longest place at each position. Guinea is part of
  // three other country names. Match ISO-3 codes only in capitals (AND).
  const normalized = words(input)
  const codes = new Set((input.match(/\b[A-Z]{3}\b/g) ?? []).filter((s) => names.has(s) && s !== 'AND' && s !== 'ARE'))
  const text = normalized.split(' ')
  const ids: string[] = [],
    rest: string[] = []
  for (let i = 0; i < text.length;) {
    const tail = text.slice(i).join(' ')
    const found = labels.find((t) => tail === t.text || tail.startsWith(t.text + ' '))
    const code = text[i].toUpperCase()
    const id = found?.id ?? (codes.has(code) ? code : undefined)
    if (id) {
      if (!ids.includes(id)) ids.push(id)
      i += found ? found.text.split(' ').length : 1
    } else rest.push(text[i++])
  }
  return {
    ids,
    terms: rest.filter((t) => t && !small.includes(t)),
  }
}
// Only advertise a pair on charts that actually show the second country.
function pairField({ key, target, place }: Entry) {
  if (place) return
  if (
    key === 'world' ||
    target.endsWith('#water-comparison') ||
    target.endsWith('#land-comparison') ||
    target.endsWith('#forest-comparison')
  )
    return 'compare'
  if (key === 'politics') return 'peer'
  if (key === 'population' && (target.startsWith('metric=') || target === '#population')) return 'partner'
  if (['relations', 'migration', 'trade', 'dependencies'].includes(key)) return 'partner'
}
const corridors: Section[] = ['relations', 'migration', 'trade']
function destination({
  entry,
  home,
  other,
  third,
  asked,
  continuing,
  url,
  current,
}: {
  entry: Entry
  home: string
  other?: string
  third?: string
  asked: number
  continuing: number
  url: URL
  current: SearchContext
}) {
  const { key, target, place } = entry
  const country = place || home
  // A statistic without a country opens on the map of the world, and with one on its history there.
  const page = isChapter(key) ? chapterPath({ key }) : key === 'world' && !country ? routes.country[0] : routes[key][0]
  if (key === 'future' || key === 'country') return asked && !entry.heading.split(' ').includes(String(asked)) ? undefined : target
  if (key === 'divides' && place) return asked ? undefined : dividesPath({ iso3: place })
  if (key === 'industry' && target === 'robotics') return asked ? undefined : '/technologies/robotics/'
  const result = new URL(key === 'industry' && target ? page + target + '/' : page, url.origin)
  const q = result.searchParams,
    old = url.searchParams
  if (country && key !== 'lebanon') q.set('country', country)
  const [params, hash] = key === 'industry' ? [''] : target.split('#')
  new URLSearchParams(params).forEach((v, k) => q.set(k, v))
  if (hash) result.hash = hash
  const same = country === current.id
  function retain(list: string[]) {
    for (const k of list) {
      const v = old.get(k)
      if (v && !q.has(k)) q.set(k, v)
    }
  }
  if (
    same &&
    (sharedMap.includes(current.section) || current.section === 'oceans' || current.section === 'fuels') &&
    (sharedMap.includes(key) || hash === 'aquaculture' || hash === 'basins')
  ) {
    new URLSearchParams(positionSuffix({ query: old })).forEach((value, k) => q.set(k, value))
  }
  const pair = pairField(entry)
  if (other && other !== country && pair) {
    q.set(pair, other)
    if (key === 'population') result.hash = 'population'
  }
  if (third && key === 'relations' && (hash === 'resolution-register' || hash === 'votes')) q.set('rollPeer', third)
  if (same && corridors.includes(key) && corridors.includes(current.section)) {
    if (/^\d{4}$/.test(old.get('product') ?? '')) retain(['product'])
    if (current.section === 'trade' && key === 'relations') q.set('year', q.has('product') ? '2024' : '2025')
    if (['exports', 'imports'].includes(old.get('flow') ?? '')) retain(['flow'])
    if (
      (key === 'relations' || key === 'migration') &&
      ['1990', '1995', '2000', '2005', '2010', '2015', '2020', '2024'].includes(old.get('year') ?? '')
    )
      retain(['year'])
  }
  if (same && key === 'land' && key === current.section) retain(['crop', 'inputs', 'supply', 'rice', 'surface'])
  const date = asked || (same ? continuing : 0)
  if (date) {
    const field = topicDate({ key, link: result, year: date })
    if (asked && !field) return
    if (field && (asked || (!q.has(field) && !q.has('period')))) {
      q.set(field, String(date))
      if (asked && key === 'climate' && field === 'year') result.hash = 'climate-history'
      if (asked && key === 'land' && field === 'harvest' && q.has('crop')) result.hash = 'harvest'
    }
  }
  return result.pathname + result.search + result.hash
}
function match({ term, text }: { term: string; text: string }) {
  const t = term.length > 4 && term.endsWith('s') ? term.slice(0, -1) : term
  return (' ' + text).includes(' ' + t)
}
export type Topic = { title: string; category: string; href: string; key: Section; label: string; score: number }
export function makeFinder({ pages = [], books = [], ...current }: SearchContext & { pages?: SearchPage[]; books?: SearchBook[] }) {
  // Country pages of Divides and the written histories are listed by the site itself, one per file.
  const kinds = new Map(books.map((book) => [book.href, book.kind]))
  const known = [
    ...entries,
    ...pages.flatMap(({ iso3, words }) => {
      const name = current.countries.find((country) => country.id === iso3)?.name
      const own = name === undefined ? [] : [entryOf({ key: 'country', row: [`${name}, 1960 to 2100`, countryPath({ name: name }), 'income life people future past could happen', iso3] })]
      return [...own, entryOf({ key: 'divides', row: ['What divides it, and its organizations', '', words, iso3] })]
    }),
    ...books.map(({ title, href, iso3, words }) => entryOf({ key: 'future', row: [title, href, words, iso3] })),
  ]
  const names = new Map(current.countries.map((p) => [p.id, p.name]))
  const labels = countryMatcher(current.countries)
  return ({ input, url }: { input: string; url: URL }) => {
    const { ids, terms: parts } = mentions({ input, labels, names })
    const dates = parts.filter((s) => /^\d{4}$/.test(s) && Number(s) >= 1750 && Number(s) <= 2026)
    const asked = dates.length === 1 ? Number(dates[0]) : 0
    const terms = asked ? parts.filter((t) => t !== dates[0]) : parts
    const continuing =
      isChapter(current.section) || current.section === 'world'
        ? selectedYear({ from: current.section, query: url.searchParams, hash: url.hash })
        : 0
    const home = ids[0] ?? current.id
    const prev = ['partner', 'peer', 'compare']
      .map((k) => url.searchParams.get(k))
      .find((k) => k && names.has(k) && k !== home)
    const other = ids[1] ?? (home === current.id && !ids.length ? (prev ?? undefined) : undefined)
    const previousPeer = current.section === 'relations' && !ids.length ? url.searchParams.get('rollPeer') : ''
    const savedPeer =
      previousPeer && names.has(previousPeer) && previousPeer !== home && previousPeer !== other
        ? previousPeer
        : undefined
    const third = ids[2] ?? savedPeer
    const otherLabel = other ? names.get(other) + (third ? ' · ' + names.get(third) : '') : undefined
    const triple = ids.length === 3 && terms.some((term) => /^(vot|un$|agreement|resolution)/.test(term))
    const label = names.get(home) ?? 'World'
    const phrase = terms.join(' ')
    const browsing = !terms.length && ids.length < 2 && !asked
    const results: Topic[] = []
    for (const entry of known) {
      const { key, title, place, heading, corpus, category, names: called } = entry
      if (place && ids.length && home !== place) continue
      if ((key === 'future' || key === 'country') && ids.length && !place) continue
      // Broad queries on national water use shouldn't resolve to peace treaty provisions
      // or historical irrigation surveys to a different crop's harvest.
      if (phrase === 'water' && entry.target.endsWith('#peacemaking')) continue
      if (asked && entry.target.startsWith('crop=') && terms.some((t) => /^(irrig|yield|potential|rain)/.test(t)))
        continue
      if (ids.length > 1 && !pairField(entry)) continue
      let score = 0
      let valid = true
      for (const term of terms) {
        if ((' ' + heading + ' ').includes(' ' + term + ' ')) score += 16
        else if (match({ text: heading, term })) score += 12
        else if (match({ text: category, term })) score += 5
        else if (match({ text: corpus, term })) score += 3
        else {
          valid = false
          break
        }
      }
      if (!valid) continue
      if (phrase) {
        if (key === 'industry' && entry.target === 'defense' && (phrase === 'defense' || phrase === 'defence')) score += 42
        if (phraseOf(title) === phrase) score += key === 'industry' && ids.length ? 5 : 42
        else if (heading.startsWith(phrase + ' ')) score += key === 'industry' && ids.length ? 3 : 16
        // A page called by its name comes before the charts in it. With a place, its charts there are as good.
        if (called.includes(phrase)) score += ids.length ? 5 : 60
      }
      if (!phrase && place && home !== place) score -= 6
      // A story set in a country stands below what is known of it.
      const book = kinds.get(entry.target)
      if (place === home && book === undefined) score += ids.length ? (terms.length ? 25 : 12) : terms.length ? 4 : 2
      if (book !== undefined && !phrase) score = ids.length ? -1 : 0
      if (ids.length && key === 'water' && entry.target === '#account' && phrase === 'water') score += 28
      if (!phrase && ids[0] === 'LBN' && key === 'lebanon') score += 5
      if (ids.length > 2 && !(triple && key === 'relations' && entry.target === '#resolution-register')) continue
      if (asked && phrase === 'heat' && entry.target === 'risk=tmax35') score += 32
      if (phrase === 'drought' && entry.target === 'risk=spei03') score += 18
      if (asked && entry.target === '#history' && home === 'LBN' && !phrase) score += 16
      if (ids.length > 1 && terms.length && key === 'population') score += 12
      if (ids.length > 1) score += key === 'relations' ? 8 : key === 'trade' ? 6 : key === 'migration' ? 3 : 0
      if (key === current.section) score += terms.length ? 1 : ids.length ? 0 : 8
      if (
        !phrase &&
        !ids.length &&
        isChapter(key) &&
        isChapter(current.section) &&
        chapters[key][0] === chapters[current.section][0]
      )
        score += 1
      const href = destination({ entry, home, other, third, asked, continuing, url, current })
      if (!href) continue
      const name = place ? (names.get(place) ?? place) : label
      const pair = other && pairField(entry) ? ' ↔ ' + (href.includes('rollPeer=') ? otherLabel : names.get(other)) : ''
      const datedTitle = !asked
        ? title
        : key === 'land' && href.endsWith('#harvest')
          ? title.replace('yields & irrigation', 'harvest')
          : key === 'fuels'
            ? title.replace(' & reserves', '')
            : title
      results.push({
        title: asked && key !== 'future' ? datedTitle + ' · ' + asked : title,
        // The words of the menu stand under nothing.
        category: book !== undefined ? 'A history to 2100' : sections.some((section) => section.href === href) ? '' : titleFor(key),
        href,
        key,
        label: book ?? (key === 'industry' || key === 'future' ? '' : name + pair),
        score,
      })
    }
    const sorted = results.sort((a, b) => b.score - a.score)
    // Keep an empty search useful as a table of contents. The compact view
    // leads with the current page and studies of the selected country.
    const seen = new Map<string, number>()
    const items = browsing
      ? sorted.filter((item) => {
          const n = (seen.get(item.key) ?? 0) + 1
          seen.set(item.key, n)
          if (item.key === current.section && !ids.length) return n <= 8
          return n <= 1 || item.score >= 10
        })
      : sorted
    return { items, count: sorted.length, browsing, place: label, other: otherLabel, asked }
  }
}
