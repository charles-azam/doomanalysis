import type { FilmKind } from '../components/FutureFilm.tsx'
import type { GlobeMark } from '../components/Globe.tsx'
import type { Chain, ChainId } from '../model/chain.ts'
import { causeIds, type LinkEnd } from '../model/futures.ts'
import { formatPercent, worldThings } from '../model/world.ts'
import { chainMeta } from './chain-meta.ts'
import { causeColors } from './palette.ts'
import { placeOf } from './places.ts'
import { causeText, eventText } from './questions.ts'

/** The chain each kind of event belongs to: when it happens in a future, the globe shows who holds that chain's weakest point. */
const chainOfKind: Record<LinkEnd, ChainId | null> = { si: 'ai', robots: 'robots', energy: 'energy', chips: 'compute', climate: 'climate', resources: 'energy', war: 'war', civil: null, disease: 'pandemics', ai: 'ai', natural: null }

export function filmKinds({ chains }: { chains: Chain[] }): Record<string, FilmKind> {
  const things = worldThings({ chains: chains, placeOf: (iso3) => placeOf({ iso3: iso3 }) })
  const marksOf = (kind: LinkEnd): GlobeMark[] => {
    const thing = things.find((entry) => entry.chain === chainOfKind[kind] && entry.topShare !== null)
    return (thing?.holders ?? []).slice(0, 4).map((holder) => ({ place: holder.numeric, point: holder.point, share: holder.share, label: `${thing?.name}: ${holder.who ?? holder.name}${holder.share === null ? '' : ` ${formatPercent({ share: holder.share })}`}` }))
  }
  const kinds: Record<string, FilmKind> = {
    si: { name: 'Superintelligence', color: '#0b0b0b', marks: marksOf('si') },
    robots: { name: eventText.robots.name, color: chainMeta.robots.color, marks: marksOf('robots') },
    energy: { name: eventText.energy.name, color: chainMeta.energy.color, marks: marksOf('energy') },
    chips: { name: eventText.chips.name, color: chainMeta.compute.color, marks: marksOf('chips') },
  }
  for (const cause of causeIds) kinds[cause] = { name: causeText[cause].name, color: causeColors[cause], marks: marksOf(cause) }
  return kinds
}
