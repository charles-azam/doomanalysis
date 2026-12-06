import { useEffect, useMemo, useRef, useState } from 'react'
import { Globe, type GlobeArc, type GlobeMark } from './Globe.tsx'
import { formatPercent, holderMarks, largestHolders, type WorldThing } from '../model/world.ts'

type ChainMeta = { id: string; name: string; color: string; kind: 'enabler' | 'cause' }
type Group = 'enabler' | 'cause'
type Selection = { kind: 'thing'; key: string } | { kind: 'place'; numeric: string; name: string } | null

const ink = '#0b0b0b'
const groupText: Record<Group, { tab: string; title: string; line: string }> = {
  enabler: { tab: 'What the future needs', title: 'The narrowest points', line: 'Share of the world held by the largest holder · Higher is narrower' },
  cause: { tab: 'What can hurt', title: 'The largest harms', line: 'Largest share of humanity hit, in the figures Wikipedia gives · Higher is worse' },
}

function ShareBar({ share, color }: { share: number | null; color: string }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--track)' }}>
      <span className="block h-full rounded-full" style={{ width: `${share === null ? 0 : Math.max(2, share * 100)}%`, background: color }} />
    </span>
  )
}

/** The figure a thing is listed by: the largest holder's share in a supply chain, the share of humanity hit in a chain of harm. */
const listed = (thing: WorldThing): number | null => (thing.kind === 'enabler' ? thing.topShare : thing.exposure)

/**
 * The globe of who holds what. A ranked list on the right, the globe on the left, and under it the selected thing
 * or country. Until the reader touches something it tours by itself: for each country, the narrowest thing it holds.
 */
export function WorldMachine({ things, chains }: { things: WorldThing[]; chains: ChainMeta[] }) {
  const [group, setGroup] = useState<Group>('enabler')
  const [chain, setChain] = useState<string>('all')
  const [selection, setSelection] = useState<Selection>(things[0] === undefined ? null : { kind: 'thing', key: things[0].key })
  const [touring, setTouring] = useState(true)
  const globeCard = useRef<HTMLDivElement>(null)

  const byKey = useMemo(() => new Map(things.map((thing) => [thing.key, thing])), [things])
  const colorOf = useMemo(() => Object.fromEntries(chains.map((entry) => [entry.id, entry.color])), [chains])
  const nameOf = useMemo(() => Object.fromEntries(chains.map((entry) => [entry.id, entry.name])), [chains])
  const lists = useMemo(() => {
    const order = new Map(chains.map((entry, index) => [entry.id, index]))
    const supply = things.filter((thing) => thing.kind === 'enabler')
    const harm = things.filter((thing) => thing.kind === 'cause').sort((a, b) => (b.exposure ?? -1) - (a.exposure ?? -1) || (order.get(a.chain) ?? 0) - (order.get(b.chain) ?? 0) || a.rank - b.rank)
    return { enabler: supply, cause: harm }
  }, [things, chains])
  const holders = useMemo(() => largestHolders({ things: things }), [things])
  const tours = useMemo(() => ({ enabler: holders.map((entry) => entry.things[0]).sort((a, b) => (b.topShare ?? 0) - (a.topShare ?? 0)).slice(0, 16), cause: lists.cause.filter((thing) => thing.exposure !== null).slice(0, 12) }), [holders, lists])
  // A thing that several chains share is listed under each of them, under the name that chain gives it.
  const shown = chain === 'all' ? lists[group] : lists[group].filter((thing) => thing.chain === chain || thing.also.some((way) => way.chain === chain))
  const nameIn = (thing: WorldThing): string => (chain === 'all' || thing.chain === chain ? thing.name : (thing.also.find((way) => way.chain === chain)?.name ?? thing.name))
  const tour = tours[group]

  useEffect(() => {
    if (!touring || tour.length === 0) return
    const timer = window.setInterval(() => {
      setSelection((current) => {
        const at = current?.kind === 'thing' ? tour.findIndex((thing) => thing.key === current.key) : -1
        return { kind: 'thing', key: tour[(at + 1) % tour.length].key }
      })
    }, 4500)
    return () => window.clearInterval(timer)
  }, [touring, tour])

  const choose = (next: Selection): void => {
    setTouring(false)
    setSelection(next)
  }
  const open = (next: Group): void => {
    setGroup(next)
    setChain('all')
    const first = tours[next][0] ?? lists[next][0]
    setSelection(first === undefined ? null : { kind: 'thing', key: first.key })
  }

  const thing = selection?.kind === 'thing' ? byKey.get(selection.key) : undefined
  const place = selection?.kind === 'place' ? selection : undefined
  const held = place === undefined ? [] : things.flatMap((entry) => entry.holders.filter((holder) => holder.numeric === place.numeric).map((holder) => ({ thing: entry, holder: holder }))).sort((a, b) => (b.holder.share ?? -1) - (a.holder.share ?? -1))

  let marks: GlobeMark[] = []
  let arcs: GlobeArc[] = []
  let focus: [number, number] | null = null
  let color = ink
  if (thing !== undefined) {
    color = colorOf[thing.chain] ?? ink
    marks = holderMarks({ holders: thing.holders, most: 9 })
    const top = thing.holders[0]
    focus = top?.point ?? null
    const joined = (key: string): [number, number] | undefined => byKey.get(key)?.holders[0]?.point
    const distinct = (arc: GlobeArc): boolean => arc.from[0] !== arc.to[0] || arc.from[1] !== arc.to[1]
    if (top !== undefined) {
      arcs = [...thing.from.flatMap((key) => (joined(key) === undefined ? [] : [{ from: joined(key) as [number, number], to: top.point }])), ...thing.into.flatMap((key) => (joined(key) === undefined ? [] : [{ from: top.point, to: joined(key) as [number, number] }]))].filter(distinct)
    }
  } else if (place !== undefined) {
    const point = held[0]?.holder.point
    marks = point === undefined ? [] : [{ place: place.numeric, point: point, share: 1, label: place.name }]
    focus = point ?? null
  }
  const most = holders[0]?.things.length ?? 1
  const withShare = holders.reduce((total, entry) => total + entry.things.length, 0)

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <div ref={globeCard} className="card scroll-mt-20 p-3">
          <div className="mx-auto max-w-[620px]">
            <Globe marks={marks} arcs={arcs} color={color} focus={focus} spin={selection === null} onPick={(picked) => choose(picked === null ? null : { kind: 'place', numeric: picked.id, name: picked.name })} />
          </div>
          <p className="min-h-10 px-2 pb-1 text-center text-sm" aria-live="polite">
            {thing !== undefined && (
              <>
                <span className="square mr-1.5" style={{ background: color }} />
                <span className="font-medium">{thing.name}</span>
                <span className="block text-xs muted">{thing.holderLabel}</span>
              </>
            )}
            {place !== undefined && <span className="font-medium">{place.name}</span>}
          </p>
        </div>

        {thing !== undefined && (
          <div className="card flex min-w-0 flex-col gap-2 p-5">
            <h3 className="card-title">
              <span className="square" style={{ background: color }} />
              {thing.name}
            </h3>
            <p className="text-xs muted">
              {thing.what} · {thing.holders.some((holder) => holder.share !== null) ? 'Share of ' : ''}
              {thing.holderLabel}
            </p>
            {thing.holders.some((holder) => holder.share !== null) ? (
              <table className="data mt-1">
                <tbody>
                  {thing.holders.map((holder) => (
                    <tr key={`${holder.numeric}-${holder.who ?? ''}`}>
                      <td className="w-2/5">
                        <button type="button" className="text-left hover:underline" onClick={() => choose({ kind: 'place', numeric: holder.numeric, name: holder.name })}>
                          {holder.who === undefined ? holder.name : `${holder.who}, ${holder.name}`}
                        </button>
                      </td>
                      <td>
                        <ShareBar share={holder.share} color={color} />
                      </td>
                      <td className="num tabular w-16">{holder.share === null ? 'named' : formatPercent({ share: holder.share })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
                {thing.holders.map((holder) => (
                  <button key={`${holder.numeric}-${holder.who ?? ''}`} type="button" className="font-medium hover:underline" onClick={() => choose({ kind: 'place', numeric: holder.numeric, name: holder.name })}>
                    {holder.who === undefined ? holder.name : `${holder.who}, ${holder.name}`}
                  </button>
                ))}
              </p>
            )}
            {[{ chain: thing.chain, name: thing.name, path: thing.path }, ...thing.also]
              .filter((way) => way.path.length > 1)
              .map((way) => (
                <p key={`${way.chain}-${way.name}`} className="text-sm">
                  <span className="square mr-1.5" style={{ background: colorOf[way.chain] ?? ink }} />
                  {way.path.join(' → ')}
                </p>
              ))}
            {thing.measures.map((line) => (
              <p key={line} className="text-sm ink-2">
                {line}
              </p>
            ))}
            {thing.quotes.slice(0, 2).map((quote) => (
              <p key={quote.id} className="text-xs ink-2">
                “{quote.quote}”{' '}
                <a className="underline" href={quote.url} target="_blank" rel="noopener">
                  Wikipedia, {quote.article}, {quote.date}
                </a>
              </p>
            ))}
            <p className="text-xs">
              <a className="underline" href={`/${thing.chain}/#node-${thing.key.split('/')[1]}`}>
                Every figure on {nameOf[thing.chain] ?? thing.chain}
              </a>
            </p>
          </div>
        )}

        {place !== undefined && (
          <div className="card flex min-w-0 flex-col gap-2 p-5">
            <h3 className="card-title">
              <span className="square" style={{ background: ink }} />
              {place.name}
            </h3>
            <p className="text-xs muted">{held.length === 0 ? 'Holds none of the things listed here' : 'What it holds · Share of the world'}</p>
            {held.length > 0 && (
              <table className="data mt-1">
                <tbody>
                  {held.map(({ thing: entry, holder }) => (
                    <tr key={`${entry.key}-${holder.who ?? ''}`}>
                      <td className="w-1/2">
                        <button type="button" className="text-left hover:underline" onClick={() => choose({ kind: 'thing', key: entry.key })}>
                          <span className="square mr-1.5" style={{ background: colorOf[entry.chain] ?? ink }} />
                          {entry.name}
                          {holder.who === undefined ? '' : ` (${holder.who})`}
                        </button>
                      </td>
                      <td>
                        <ShareBar share={holder.share} color={colorOf[entry.chain] ?? ink} />
                      </td>
                      <td className="num tabular w-16">{holder.share === null ? 'named' : formatPercent({ share: holder.share })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        <div className="card flex min-w-0 flex-col gap-2 p-5">
          <h3 className="card-title">
            <span className="square" style={{ background: ink }} />
            Who holds the most
          </h3>
          <p className="text-xs muted">Things the future needs of which each country is the largest holder, of {withShare} with a share on Wikipedia · Higher holds more</p>
          <table className="data mt-1">
            <tbody>
              {holders.slice(0, 10).map((entry) => (
                <tr key={entry.numeric}>
                  <td className="w-2/5">
                    <button
                      type="button"
                      className="text-left hover:underline"
                      onClick={() => {
                        choose({ kind: 'place', numeric: entry.numeric, name: entry.name })
                        globeCard.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                    >
                      {entry.name}
                    </button>
                  </td>
                  <td>
                    <ShareBar share={entry.things.length / most} color={ink} />
                  </td>
                  <td className="num tabular w-16">{entry.things.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card flex min-w-0 flex-col gap-3 p-5 lg:sticky lg:top-20 lg:self-start">
        <div className="flex flex-wrap gap-1.5">
          {(['enabler', 'cause'] as const).map((entry) => (
            <button key={entry} type="button" className="pill pill-solo" aria-pressed={group === entry} onClick={() => open(entry)}>
              {groupText[entry].tab}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="card-title">
            <span className="square" style={{ background: ink }} />
            {groupText[group].title}
          </h3>
          <button type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" aria-pressed={touring} onClick={() => setTouring(!touring)}>
            {touring ? 'Tour playing' : 'Play the tour'}
          </button>
        </div>
        <p className="text-xs muted">{groupText[group].line}</p>
        <div className="flex flex-wrap gap-1.5">
          {[{ id: 'all', name: 'All', color: ink }, ...chains.filter((entry) => entry.kind === group && things.some((item) => item.chain === entry.id || item.also.some((way) => way.chain === entry.id)))].map((entry) => (
            <button key={entry.id} type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" aria-pressed={chain === entry.id} onClick={() => setChain(entry.id)}>
              <span className="square mr-1" style={{ background: entry.color }} />
              {entry.name}
            </button>
          ))}
        </div>
        <ol className="flex max-h-[62vh] flex-col overflow-y-auto">
          {shown.map((entry) => {
            const active = thing?.key === entry.key
            const figure = listed(entry)
            const names = entry.holders.slice(0, 3).map((holder) => holder.who ?? holder.name)
            return (
              <li key={entry.key}>
                <button type="button" className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-md px-2 py-2 text-left hover:bg-[var(--surface-2)]" style={active ? { background: 'var(--surface-2)' } : undefined} aria-pressed={active} onClick={() => choose({ kind: 'thing', key: entry.key })}>
                  <span className="min-w-0 truncate text-sm font-medium">
                    {[...new Set([entry.chain, ...entry.also.map((way) => way.chain)])].map((id) => (
                      <span key={id} className="square mr-1.5" style={{ background: colorOf[id] ?? ink }} title={nameOf[id]} />
                    ))}
                    {nameIn(entry)}
                  </span>
                  <span className="tabular text-sm">{figure === null ? '' : formatPercent({ share: figure })}</span>
                  <span className="min-w-0 truncate text-xs muted">
                    {names.join(', ')}
                    {entry.holders.length > 3 ? ` +${entry.holders.length - 3}` : ''}
                  </span>
                  <span className="w-24">
                    <ShareBar share={figure} color={colorOf[entry.chain] ?? ink} />
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
