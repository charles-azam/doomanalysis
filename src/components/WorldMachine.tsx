import { useEffect, useMemo, useState } from 'react'
import { Globe, type GlobeArc, type GlobeMark } from './Globe.tsx'
import { formatPercent, type WorldThing } from '../model/world.ts'

type ChainMeta = { id: string; name: string; color: string }
type Selection = { kind: 'thing'; key: string } | { kind: 'place'; numeric: string; name: string } | null

const ink = '#0b0b0b'

function ShareBar({ share, color }: { share: number | null; color: string }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--track)' }}>
      <span className="block h-full rounded-full" style={{ width: `${Math.max(2, (share ?? 0) * 100)}%`, background: color }} />
    </span>
  )
}

/**
 * The globe of who makes what. A ranked list on the right, the globe on the left, and under it the selected thing
 * or country. Until the reader touches something it tours the most concentrated things by itself.
 */
export function WorldMachine({ things, chains }: { things: WorldThing[]; chains: ChainMeta[] }) {
  const [chain, setChain] = useState<string>('all')
  const [selection, setSelection] = useState<Selection>(things[0] === undefined ? null : { kind: 'thing', key: things[0].key })
  const [touring, setTouring] = useState(true)

  const byKey = useMemo(() => new Map(things.map((thing) => [thing.key, thing])), [things])
  const colorOf = useMemo(() => Object.fromEntries(chains.map((entry) => [entry.id, entry.color])), [chains])
  const tour = useMemo(() => things.filter((thing) => thing.topShare !== null).slice(0, 14), [things])
  const listed = chain === 'all' ? things : things.filter((thing) => thing.chain === chain)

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

  const thing = selection?.kind === 'thing' ? byKey.get(selection.key) : undefined
  const place = selection?.kind === 'place' ? selection : undefined
  const held = place === undefined ? [] : things.flatMap((entry) => entry.holders.filter((holder) => holder.numeric === place.numeric).map((holder) => ({ thing: entry, holder: holder }))).sort((a, b) => (b.holder.share ?? -1) - (a.holder.share ?? -1))

  let marks: GlobeMark[] = []
  let arcs: GlobeArc[] = []
  let focus: [number, number] | null = null
  let color = ink
  if (thing !== undefined) {
    color = colorOf[thing.chain] ?? ink
    marks = thing.holders.map((holder) => ({ place: holder.numeric, point: holder.point, share: holder.share, label: `${holder.who ?? holder.name}${holder.share === null ? '' : ` ${formatPercent({ share: holder.share })}`}` }))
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

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="card p-3">
          <div className="mx-auto max-w-[620px]">
            <Globe marks={marks} arcs={arcs} color={color} focus={focus} spin={selection === null} onPick={(picked) => choose(picked === null ? null : { kind: 'place', numeric: picked.id, name: picked.name })} />
          </div>
        </div>

        {thing !== undefined && (
          <div className="card flex min-w-0 flex-col gap-2 p-5">
            <h3 className="card-title">
              <span className="square" style={{ background: color }} />
              {thing.name}
            </h3>
            <p className="text-xs muted">
              {thing.what} · Share of {thing.holderLabel}
            </p>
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
            {thing.path.length > 1 && <p className="text-sm">{thing.path.join(' → ')}</p>}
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
          </div>
        )}

        {place !== undefined && (
          <div className="card flex min-w-0 flex-col gap-2 p-5">
            <h3 className="card-title">
              <span className="square" style={{ background: ink }} />
              {place.name}
            </h3>
            <p className="text-xs muted">{held.length === 0 ? 'Holds none of the things listed here' : 'What the world gets from it · share of the world'}</p>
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
      </div>

      <div className="card flex min-w-0 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="card-title">
            <span className="square" style={{ background: ink }} />
            The narrowest points
          </h3>
          <button type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" aria-pressed={touring} onClick={() => setTouring(!touring)}>
            {touring ? 'Tour playing' : 'Play the tour'}
          </button>
        </div>
        <p className="text-xs muted">Share of the world held by the largest holder · Higher is narrower</p>
        <div className="flex flex-wrap gap-1.5">
          {[{ id: 'all', name: 'All', color: ink }, ...chains.filter((entry) => things.some((item) => item.chain === entry.id))].map((entry) => (
            <button key={entry.id} type="button" className="pill pill-solo !px-2.5 !py-1 !text-xs" aria-pressed={chain === entry.id} onClick={() => setChain(entry.id)}>
              <span className="square mr-1" style={{ background: entry.color }} />
              {entry.name}
            </button>
          ))}
        </div>
        <ol className="flex max-h-[720px] flex-col overflow-y-auto">
          {listed.map((entry) => {
            const top = entry.holders[0]
            const active = thing?.key === entry.key
            return (
              <li key={entry.key}>
                <button type="button" className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-md px-2 py-2 text-left hover:bg-[var(--surface-2)]" style={active ? { background: 'var(--surface-2)' } : undefined} aria-pressed={active} onClick={() => choose({ kind: 'thing', key: entry.key })}>
                  <span className="min-w-0 truncate text-sm font-medium">
                    <span className="square mr-1.5" style={{ background: colorOf[entry.chain] ?? ink }} />
                    {entry.name}
                  </span>
                  <span className="tabular text-sm">{entry.topShare === null ? '' : formatPercent({ share: entry.topShare })}</span>
                  <span className="min-w-0 truncate text-xs muted">{top === undefined ? '' : (top.who ?? top.name)}</span>
                  <span className="w-24">
                    <ShareBar share={entry.topShare} color={colorOf[entry.chain] ?? ink} />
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
