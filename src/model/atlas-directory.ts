import { directory, type Section } from '../data/atlas/directory.ts'
import { chapterPath, chapters, type Chapter } from './atlas-sections.ts'

export type NamedPlace = { id: string; name: string }
export type SearchContext = { section: Section; id: string; countries: NamedPlace[] }
const routes = {
  world: ['/world/', 'Statistics'],
  profile: ['/economy/profile/', 'Economic profile'],
  dependencies: ['/economy/dependencies/', 'Dependencies'],
  trade: ['/economy/', 'Trade'],
  industry: ['/industries/', 'Industries'],
}
function isChapter(key: Section): key is Chapter {
  return Object.hasOwn(chapters, key)
}
export const titleFor = (key: Section) => (isChapter(key) ? chapters[key][1] : routes[key][1])
function words(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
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
const entries = (Object.keys(directory) as Section[]).flatMap((key) =>
  directory[key].map(([title, target, alias = '', place]) => ({
    key,
    title,
    target,
    place,
    heading: words(title),
    category: words(titleFor(key)),
    corpus: words(alias + ' ' + (isChapter(key) ? chapters[key][0] : '') + ' ' + (place ?? '')),
  })),
)
type Entry = (typeof entries)[number]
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
    terms: rest.filter(
      (t) => t && !['in', 'of', 'the', 'for', 'between', 'and', 'vs', 'with', 'to', 'by', 'from', 'per'].includes(t),
    ),
  }
}
const maps: Section[] = [
  'climate',
  'emissions',
  'exposure',
  'water',
  'storage',
  'land',
  'forests',
  'energy',
  'population',
]
const paired: Section[] = ['relations', 'migration', 'trade', 'dependencies', 'politics', 'world']
const corridors: Section[] = ['relations', 'migration', 'trade']
function destination({
  entry,
  home,
  other,
  url,
  current,
}: {
  entry: Entry
  home: string
  other?: string
  url: URL
  current: SearchContext
}) {
  const { key, target, place } = entry
  const country = place || home
  const page = isChapter(key) ? chapterPath({ key }) : routes[key][0]
  if (key === 'industry' && target === 'robotics') return '/technologies/robotics/'
  const result = new URL(key === 'industry' ? page + target + '/' : page, url.origin)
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
  if (same && maps.includes(current.section) && maps.includes(key)) {
    const lat = old.get('lat'),
      lon = old.get('lon')
    if (lat && lon && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lon)) <= 180) retain(['lat', 'lon'])
    if (/^[-\d.,]+$/.test(old.get('view') ?? '')) retain(['view'])
  }
  if (other && other !== country && paired.includes(key) && !place)
    q.set(key === 'politics' ? 'peer' : key === 'world' ? 'compare' : 'partner', other)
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
  if (same && key === current.section && ['world', 'relations', 'migration', 'population'].includes(key))
    retain(['year'])
  if (same && key === 'land' && key === current.section) retain(['crop', 'inputs', 'supply'])
  if (same && key === 'world' && key === current.section && old.get('view') === 'map') retain(['view'])
  return result.pathname + result.search + result.hash
}
function match({ term, text }: { term: string; text: string }) {
  const t = term.length > 4 && term.endsWith('s') ? term.slice(0, -1) : term
  return (' ' + text).includes(' ' + t)
}
export type Topic = { title: string; category: string; href: string; key: Section; label: string; score: number }
export function makeFinder(current: SearchContext) {
  const names = new Map(current.countries.map((p) => [p.id, p.name]))
  const labels = countryMatcher(current.countries)
  return ({ input, url }: { input: string; url: URL }) => {
    const { ids, terms } = mentions({ input, labels, names })
    const home = ids[0] ?? current.id
    const prev = ['partner', 'peer', 'compare']
      .map((k) => url.searchParams.get(k))
      .find((k) => k && names.has(k) && k !== home)
    const other = ids[1] ?? (home === current.id && !ids.length ? (prev ?? undefined) : undefined)
    const label = names.get(home) ?? 'World'
    const phrase = terms.join(' ')
    const browsing = !terms.length && ids.length < 2
    const results: Topic[] = []
    for (const entry of entries) {
      const { key, title, place, heading, corpus, category } = entry
      if (place && ids.length && home !== place) continue
      if (ids.length > 1 && (!paired.includes(key) || place)) continue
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
        if (heading === phrase) score += key === 'industry' && ids.length ? 5 : 42
        else if (heading.startsWith(phrase + ' ')) score += 16
        if (phrase === category) score += 5
      }
      if (!phrase && place && home !== place) score -= 6
      if (place === home) score += ids.length ? (terms.length ? 25 : 12) : terms.length ? 4 : 2
      if (ids.length && key === 'water' && entry.target === '#account' && phrase === 'water') score += 28
      if (!phrase && ids[0] === 'LBN' && key === 'lebanon') score += 5
      if (ids.length > 2) continue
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
      const href = destination({ entry, home, other, url, current })
      const name = place ? (names.get(place) ?? place) : label
      const pair = other && paired.includes(key) && !place ? ' ↔ ' + names.get(other) : ''
      results.push({ title, category: titleFor(key), href, key, label: key === 'industry' ? '' : name + pair, score })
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
    return { items, count: sorted.length, browsing, place: label, other: other ? names.get(other) : undefined }
  }
}
