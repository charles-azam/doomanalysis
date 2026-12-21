import { missingColor, type MagnitudeScale } from '../map-scale.ts'

// Diplometrics v3. A grade is a directory classification, never a bilateral score.
export type Grade = 1 | 2 | 3 | 4 | 5 | 6
export type Focus = 1 | 2 | 3
export type Post = [first: number, last: number, grade: Grade, focus: Focus]
export type Missions = { sent: Record<string, Post[]>; received: Record<string, Post[]> }
export type EmbassyPair = { sent?: Post; received?: Post }
export type MissionPeriod = EmbassyPair & { first: number; last: number }
export const missionSource = {
  series: 'https://doi.org/10.7910/DVN/YM3UOO',
  manual: 'https://dataverse.harvard.edu/api/access/datafile/10756861?format=original',
  school: 'https://korbel.du.edu/pardee/diplomatic-representation/',
}

const titles: Record<Grade, string> = {
  6: 'Ambassador',
  5: 'Minister / envoy',
  4: 'Chargé',
  3: 'Interests desk',
  2: 'Via third party',
  1: 'Unknown rank',
}
const outlines: Record<Grade, string> = {
  6: 'Ambassador or equivalent',
  5: 'Minister or envoy',
  4: 'Chargé d’affaires',
  3: 'Interests desk',
  2: 'Interests served by another party',
  1: 'Rank unspecified',
}
export function rankTitle(post?: Post) {
  if (!post) return '—'
  return post[3] === 3 ? 'Interruption' : titles[post[2]]
}
export function rankDetail(post?: Post) {
  if (!post) return 'No entry'
  if (post[3] === 3) return 'Recall, expulsion, severance or withdrawal'
  return outlines[post[2]] + (post[3] === 2 ? ' · multiple accreditation' : '')
}
export function periodLabel({ first, last }: { first: number; last: number }) {
  return first === last ? String(first) : first + '–' + last
}

export function diplomaticPosts({
  missions,
  partner,
  year,
}: {
  missions: Missions
  partner: string
  year: number
}): EmbassyPair {
  const present = ([first, last]: Post) => first <= year && last >= year
  return { sent: missions.sent[partner]?.find(present), received: missions.received[partner]?.find(present) }
}

// Merge only adjacent years with the same two underlying entries. Preserve
// directory gaps as gaps, including one-sided omissions and missing years.
export function missionHistory({ missions, partner }: { missions: Missions; partner: string }) {
  const result: MissionPeriod[] = []
  for (let year = 1960; year <= 2025; year++) {
    const { sent, received } = diplomaticPosts({ missions, partner, year })
    if (!sent && !received) continue
    const last = result.at(-1)
    if (last && last.last === year - 1 && last.sent === sent && last.received === received) last.last = year
    else result.push({ sent, received, first: year, last: year })
  }
  return result
}

export const networkKey = [
  { name: 'Both directions', color: '#245d65' },
  { name: 'Sent only', color: '#84b896' },
  { name: 'Received only', color: '#97b5d7' },
  { name: 'Interruption', color: '#b76a34' },
] as const

export function networkCategory({ sent, received }: EmbassyPair) {
  if (sent?.[3] === 3 || received?.[3] === 3) return 3
  if (sent && received) return 0
  if (sent) return 1
  if (received) return 2
  return undefined
}

export const networkScale: MagnitudeScale = {
  unit: 'Directory',
  ticks: [],
  position: (i) => (i + 0.5) / networkKey.length,
  shade: (i) => (i == null ? missingColor : (networkKey[i]?.color ?? missingColor)),
  gradient: 'none',
}

// The timeline shows the direction-specific rank, while the map shows
// reciprocity. In both views a reported interruption takes precedence.
export function postColor(post: Post) {
  if (post[3] === 3) return networkKey[3].color
  return {
    6: '#245d65',
    5: '#4c8980',
    4: '#76afa3',
    3: '#acbea5',
    2: '#acbea5',
    1: '#adb2be',
  }[post[2]]
}
