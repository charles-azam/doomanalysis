import type { FilmKind } from '../components/FutureFilm.tsx'
import type { GlobeMark } from '../components/Globe.tsx'
import type { Chain, ChainId } from '../model/chain.ts'
import { causeIds, type LinkEnd } from '../model/futures.ts'
import { holderMarks, worldThings } from '../model/world.ts'
import { chainMeta } from './chain-meta.ts'
import { causeColors } from './palette.ts'
import { placeOf } from './places.ts'
import { causeText, eventText } from './questions.ts'

/**
 * Where the globe looks when a kind of event happens in a future: the first-ranked box of its chain that names a
 * country. Civil war is a box of the war chain and superintelligence comes out of the laboratories, so those two
 * boxes are named here.
 */
const lookAt: Record<LinkEnd, { chain: ChainId; node?: string }> = {
  si: { chain: 'ai', node: 'laboratories' },
  robots: { chain: 'robots' },
  energy: { chain: 'energy' },
  chips: { chain: 'compute' },
  climate: { chain: 'climate' },
  resources: { chain: 'materials' },
  war: { chain: 'war' },
  civil: { chain: 'war', node: 'civil' },
  disease: { chain: 'pandemics' },
  ai: { chain: 'ai' },
  natural: { chain: 'nature' },
}

export function filmKinds({ chains }: { chains: Chain[] }): Record<string, FilmKind> {
  // Every chain apart, so that a box two chains share stays under both.
  const byChain = new Map(chains.map((chain) => [chain.id, worldThings({ chains: [chain], placeOf: (iso3) => placeOf({ iso3: iso3 }) }).sort((a, b) => a.rank - b.rank)]))
  const marksOf = (kind: LinkEnd): { marks: GlobeMark[]; place: string } => {
    const { chain, node } = lookAt[kind]
    const things = byChain.get(chain) ?? []
    const thing = node === undefined ? things[0] : things.find((entry) => entry.key === `${chain}/${node}`)
    return { marks: thing === undefined ? [] : holderMarks({ holders: thing.holders, most: 5 }), place: thing?.holderLabel ?? '' }
  }
  const kinds: Record<string, FilmKind> = {
    si: { name: 'Superintelligence', color: '#0b0b0b', ...marksOf('si') },
    robots: { name: eventText.robots.name, color: chainMeta.robots.color, ...marksOf('robots') },
    energy: { name: eventText.energy.name, color: chainMeta.energy.color, ...marksOf('energy') },
    chips: { name: eventText.chips.name, color: chainMeta.compute.color, ...marksOf('chips') },
  }
  for (const cause of causeIds) kinds[cause] = { name: causeText[cause].name, color: causeColors[cause], ...marksOf(cause) }
  return kinds
}
