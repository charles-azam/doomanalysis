import { useEffect, useMemo, useState } from 'react'
import { lighter } from './homes.ts'
import { visited } from './runtime.ts'
import { Shelf } from './Shelf.tsx'
import { clothOf, endingsSaid, readingsOf, type ShelfFile, type Written } from './shelf.ts'
import { Lengths } from './Ways.tsx'

const place = ({ seed }: Written): number => { const at = lighter.indexOf(seed); return at < 0 ? lighter.length : at }
/** The page of all the histories that are written in full: the shelf, and under it what happens in each of them. */
export function Books({ shelf, written }: { shelf: ShelfFile; /** In the order of the shelf. */ written: Written[] }) {
  const [read, setRead] = useState<Set<number>>(new Set())
  useEffect(() => { setRead(new Set(visited())) }, [])
  /** The lighter ones in the order of homes.ts, then the others as they stand on the shelf. */
  const sorted = useMemo(() => [...written].sort((a, b) => place(a) - place(b)), [written])
  /** The colour of each on the shelf, which its title in the list wears too. */
  const cloths = useMemo(() => new Map(shelf.spines.map((entry) => [entry.seed, clothOf({ spine: entry })])), [shelf])
  return (
    <>
      <Shelf shelf={shelf} book={null} changed={false} written={written} onOpen={(seed) => { const hand = written.find((entry) => entry.seed === seed); window.location.assign(hand ? readingsOf(hand)[0].href : `/century/?future=${seed}`) }} />
      <div className="century-titles">{([['The lighter ones', true], ['The others, from the worst century to the best', false]] as const).map(([name, light]) => (
        <section key={name}>
          <h2>{name}</h2>
          <ul>{sorted.filter((entry) => entry.light === light).map((entry) => (
            <li key={entry.seed} className={read.has(entry.seed) ? 'read' : ''}>
              <a href={readingsOf(entry)[0].href}><i style={{ background: cloths.get(entry.seed) }} />{entry.title}</a>
              <p>{entry.promise}</p>
              <span><Lengths entry={entry} />{entry.endings > 0 && `, with ${endingsSaid({ count: entry.endings })}`}</span>
            </li>
          ))}</ul>
        </section>
      ))}</div>
    </>
  )
}
