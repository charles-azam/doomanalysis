import { cantons, cantonsByRegion, groups } from '../relations/switzerland.ts'

type RegionalContext = { id: string; district: string; query: URLSearchParams }

function ballotContext({ query }: { query: URLSearchParams }) {
  const next = new URLSearchParams()
  const proposal = query.get('proposal') ?? ''
  const council = query.get('council') ?? ''
  const align = query.get('align') ?? ''
  if (/^\d{1,4}$/.test(proposal)) next.set('proposal', proposal)
  if (/^\d{4}$/.test(council)) next.set('council', council)
  if (Object.hasOwn(groups, align)) next.set('align', align)
  return next
}

const swissTopics = {
  language: ['language', 'main', 'multiple', 'home', 'work', 'study'],
  religion: ['religion', 'affiliation'],
}
type Topic = keyof typeof swissTopics
function areaContext({ query, next, link }: { query: URLSearchParams; next: URLSearchParams; link?: Topic }) {
  const topic = query.get('localTopic') || 'religion'
  const sameSurvey = !link || swissTopics[link].includes(topic)
  const rules: Record<string, RegExp> = {
    localGroup: /^[1-9]\d{0,3}$/,
    localBase: /^\d{1,3}$/,
    localYear: /^\d{4}$/,
    localUnit: /^(count|share)$/,
    regional: /^[A-Za-z0-9]{1,28}$/,
    regionalUnit: /^(share|people|change|growth)$/,
    areaYear: /^\d{4}$/,
    areaFrom: /^\d{4}$/,
  }
  const target = link && !sameSurvey ? link : topic
  if ((link || query.has('localTopic')) && /^[A-Za-z0-9]{1,28}$/.test(target)) next.set('localTopic', target)
  for (const [key, rule] of Object.entries(rules)) {
    const value = query.get(key)
    if (!value || !rule.test(value)) continue
    // Category numbers and demographic bases are specific to one question.
    if ((key === 'localGroup' || key === 'localBase') && !sameSurvey) continue
    if (link && key === 'localBase' && (target === 'religion' || target === 'language')) continue
    next.set(key, value)
  }
  if (link && !(Number(next.get('localYear')) >= 2010 && Number(next.get('localYear')) <= 2024))
    next.set('localYear', '2024')
}

export function cantonVoteLink({ id, district, query }: RegionalContext) {
  if (id !== 'CHE' || !Object.hasOwn(cantonsByRegion, district)) return
  const next = new URLSearchParams({ country: id, canton: cantonsByRegion[district] })
  ballotContext({ query }).forEach((value, key) => next.set(key, value))
  areaContext({ query, next })
  return '/societies/politics/?' + next.toString() + '#swiss'
}

export function cantonSurveyLink({
  canton,
  number,
  year,
  group,
  query,
  link,
}: {
  canton: string
  number: number
  year: number
  group: string
  query: URLSearchParams
  link: Topic
}) {
  const next = new URLSearchParams({
    country: 'CHE',
    district: cantons[canton],
    proposal: String(number),
    council: String(year),
    align: group,
  })
  areaContext({ query, next, link })
  return '/societies/communities/?' + next.toString() + '#local'
}

// Area links can go both ways. A historical census on different boundaries
// must never inherit an area code from the age map (India 2011 vs 2019).
export function regionalLink({ id, href, query }: Omit<RegionalContext, 'district'> & { href: string }) {
  if (id === 'IND') return href
  const [path, fragment] = href.split('#', 2)
  const next = id === 'CHE' ? ballotContext({ query }) : new URLSearchParams()
  areaContext({ query, next })
  return path + (next.size ? '&' + next.toString() : '') + (fragment ? '#' + fragment : '')
}
