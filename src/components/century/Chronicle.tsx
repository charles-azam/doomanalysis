import { useMemo, useState, type MouseEvent, type PointerEvent } from 'react'
import type { Spot } from './BookGlobe.tsx'
import { countryPath } from '../../model/country-path.ts'
import { chiefOf, killedSaid, lanes, nameOn, type Entry } from '../../model/century/chronicle.ts'
import { opening, today } from '../../model/century/clock.ts'

const first = today, last = 2100, high = 64, head = 20
const across = (year: number): number => 1 + (98 * (year - first)) / (last - first)
/** The radius for so many dead. It grows far slower than their number, so that a famine still shows beside a nuclear war: the legend gives three of them. */
const radius = (dead: number): number => (dead < 1000 ? 4 : 3.2 + 2.6 * (dead / 1e6) ** 0.27)
const samples = [{ dead: 0, name: 'nobody counted' }, { dead: 1e5, name: '100,000' }, { dead: 1e7, name: '10 million' }, { dead: 1e9, name: '1 billion' }]
/** On a wide page, the pixels between two years and those of a letter, by which marks and names are kept off each other. And how far a press may miss its mark. */
const wide = 12.2, reach = 20, letter = 7.4
const inDecade = 12

type Mark = { entry: Entry; x: number; y: number; r: number }
/** Where each entry stands: its year across, its lane down, and beside the marks of the same years where there is room. */
function marksOf({ entries }: { entries: Entry[] }): Mark[] {
  return lanes.flatMap(({ id }, at) => {
    const placed: Mark[] = [], middle = at * high + head + (high - head) / 2
    for (const entry of entries.filter(({ lane }) => lane === id).sort((a, b) => b.dead - a.dead || b.weight - a.weight)) {
      const r = radius(entry.dead), room = (high - head) / 2 - 2
      const clash = (y: number): number => placed.reduce((sum, mark) => sum + Math.max(0, mark.r + r + 0.6 - Math.hypot((mark.entry.year - entry.year) * wide, mark.y - y)), 0)
      const tries = [0, 8.6, 14, -8.6, -14].map((off) => middle + Math.max(-room, Math.min(room, off))), y = tries.reduce((best, now) => (clash(now) < clash(best) ? now : best))
      placed.push({ entry: entry, x: across(entry.year), y: y, r: r })
    }
    return placed
  })
}

type Name = { mark: Mark; says: string; anchor: 'start' | 'middle' | 'end' }
/** The names that fit over the marks of each lane, that of `chief` and then the heaviest first. */
function namesOf({ marks, chief }: { marks: Mark[]; chief?: Mark }): Name[] {
  const whole = (last - first) * wide * 1.02, rank = (mark: Mark): number => (mark === chief ? Infinity : mark.entry.weight)
  return lanes.flatMap(({ id }) => {
    const placed: (Name & { from: number; to: number })[] = []
    for (const mark of marks.filter(({ entry }) => entry.lane === id).sort((a, b) => rank(b) - rank(a))) {
      const says = nameOn({ entry: mark.entry }), long = says.length * letter + 6, at = (mark.x / 100) * whole
      const ways = ([['start', at - 4], ['middle', at - long / 2], ['end', at + 4 - long]] as const).filter(([, from]) => from >= 0 && from + long <= whole && placed.every((other) => from > other.to + 9 || from + long < other.from - 9))
      if (ways.length > 0) placed.push({ mark: mark, says: says, anchor: ways[0][0], from: ways[0][1], to: ways[0][1] + long })
    }
    return placed
  })
}

/** Everything that matters in one future, on nine lanes from today to 2100: a mark for each event, what led to it and what it led to, and its events in words, a decade at a time. */
export function Chronicle({ seed, entries, stops, year, shown, chosen, place, spots, onChoose, onYear }: {
  seed: number; entries: Entry[]; /** The year in which the record breaks off. */ stops: number | null; /** The year on the globe. */ year: number
  /** The entry on the globe, chosen by the reader or by the film. */ shown: Entry | null; chosen: boolean; /** The country chosen on the globe: its events stand out. */ place: string | null; spots: Record<string, Spot>
  onChoose: (entry: Entry) => void; onYear: (year: number) => void
}) {
  const [over, setOver] = useState<Mark | null>(null), [all, setAll] = useState(false)
  const marks = useMemo(() => marksOf({ entries: entries }), [entries]), byNumber = useMemo(() => new Map(marks.map((mark) => [mark.entry.n, mark])), [marks])
  const names = useMemo(() => namesOf({ marks: marks }), [marks])
  const leads = useMemo(() => { const to = new Map<number, Entry[]>(); for (const entry of entries) for (const n of entry.from) to.set(n, [...(to.get(n) ?? []), entry]); return to }, [entries])
  const tall = lanes.length * high + 22, before = shown === null ? [] : shown.from.flatMap((n) => byNumber.get(n)?.entry ?? []), after = shown === null ? [] : chiefOf({ entries: leads.get(shown.n) ?? [], most: 6, each: 2 })
  const linked = new Set([...before, ...after].map(({ n }) => n)), own = shown === null ? undefined : byNumber.get(shown.n)
  const owned = place === null || chosen ? null : entries.filter(({ places }) => places.includes(place)), apart = (entry: Entry): boolean => chosen || (owned !== null && !entry.places.includes(place!))
  /** The mark under the mouse, or on a phone, where no name fits on the chart, the one pressed. */
  const tip = over ?? (chosen ? own ?? null : null)
  const nearest = (event: MouseEvent<HTMLElement>): { mark: Mark | null; year: number } => {
    const box = event.currentTarget.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top, far = (mark: Mark): number => Math.max(0, Math.hypot((mark.x / 100) * box.width - x, mark.y - y) - mark.r)
    const mark = marks.reduce<Mark | null>((best, now) => (best === null || far(now) < far(best) ? now : best), null)
    return { mark: mark !== null && far(mark) <= reach ? mark : null, year: Math.min(stops ?? last, Math.max(first, Math.round(first + (((x / box.width) * 100 - 1) / 98) * (last - first)))) }
  }
  const decades = [...new Set(entries.map((entry) => Math.floor(entry.year / 10) * 10))], decade = Math.min(Math.floor((shown?.year ?? year) / 10) * 10, decades.at(-1) ?? 2020)
  const line = (entry: Entry) => <button type="button" className={entry.n === shown?.n ? 'on' : undefined} onClick={() => onChoose(entry)}><span>{entry.year}</span><b>{entry.says}</b>{entry.dead >= 1000 && <small>{killedSaid({ entry: entry })}</small>}</button>
  const rows = (some: Entry[]) => <ul>{some.map((entry) => <li key={entry.n}>{line(entry)}</li>)}</ul>
  const spanOf = (from: number): string => (from === 2020 ? `${opening}–2029` : from === 2100 ? '2100' : `${from}–${from + 9}`)
  return (
    <section className="chronicle">
      <h2>What happens in future {seed.toLocaleString('en-US')}</h2>
      <p className="grey">{entries.length} events · the larger the mark, the more people it kills · press one to see what led to it · chance draws the years, so another future has others</p>
      <ul className="sizes" aria-hidden="true">{samples.map(({ dead, name }) => { const r = radius(dead); return <li key={name}><svg width={2 * r + 2} height={2 * r + 2}><circle cx={r + 1} cy={r + 1} r={r} className={dead === 0 ? 'none' : undefined} /></svg>{name}{dead === 1e5 ? ' killed' : ''}</li> })}</ul>
      <div className="board">
      <ul className="lane-names" aria-hidden="true">{lanes.map(({ id, name }) => <li key={id} style={{ height: high }}>{name}</li>)}</ul>
      <div className="lanes" onClick={(event) => { const at = nearest(event); if (at.mark) onChoose(at.mark.entry); else onYear(at.year) }} onPointerMove={(event: PointerEvent<HTMLDivElement>) => { if (event.pointerType === 'mouse') setOver(nearest(event).mark) }} onPointerLeave={() => setOver(null)}>
        <svg width="100%" height={tall} role="img" aria-label={`${entries.length} events of future ${seed} by year, from ${opening} to 2100. The list under the chart gives them in words.`}>
          {lanes.map(({ id }, at) => <line key={id} x1="0" x2="100%" y1={(at + 1) * high} y2={(at + 1) * high} className="rule" />)}
          {[2030, 2040, 2050, 2060, 2070, 2080, 2090, 2100].map((mark) => <text key={mark} x={`${across(mark)}%`} y={tall - 4} className={mark === 2100 ? 'end' : 'middle'}>{mark}</text>)}
          <line x1={`${across(year)}%`} x2={`${across(year)}%`} y1="0" y2={tall - 20} className="now" />
          {stops !== null && <><line x1={`${across(stops)}%`} x2={`${across(stops)}%`} y1="0" y2={tall - 20} className="stop" /><text x={`${across(stops) + 1}%`} y={tall / 2} className="stop">The record stops</text></>}
          {own !== undefined && [...linked].map((n) => { const other = byNumber.get(n)!; return <line key={n} x1={`${own.x}%`} y1={own.y} x2={`${other.x}%`} y2={other.y} className="link" /> })}
          {marks.map(({ entry, x, y, r }) => <circle key={entry.n} cx={`${x}%`} cy={y} r={r} className={[entry.dead < 1000 && 'none', entry.n === shown?.n ? 'on' : linked.has(entry.n) ? 'linked' : apart(entry) ? 'back' : null].filter(Boolean).join(' ') || undefined} />)}
          {(chosen ? namesOf({ marks: marks.filter((mark) => mark === own || linked.has(mark.entry.n)), chief: own }) : names).map(({ mark: { entry, x, y, r }, says, anchor }) => {
            const top = lanes.findIndex(({ id }) => id === entry.lane) * high
            return <g key={entry.n} className={!chosen && apart(entry) ? 'name back' : 'name'}><line x1={`${x}%`} x2={`${x}%`} y1={top + 19} y2={y - r} /><text x={`${x}%`} y={top + 15} dx={anchor === 'start' ? -4 : anchor === 'end' ? 4 : 0} className={anchor}>{says}</text></g>
          })}
        </svg>
        {tip !== null && <div className={over === null ? 'tip pressed' : 'tip'} style={{ top: tip.y + tip.r + 6, ...(tip.x > 60 ? { right: `${100 - tip.x}%` } : { left: `${tip.x}%` }) }}><b>{tip.entry.year}</b> {tip.entry.says}{tip.entry.dead >= 1000 && `, ${killedSaid({ entry: tip.entry })}`}</div>}
      </div>
      </div>
      <div className="words">
        <div className="one" aria-live={chosen ? 'polite' : 'off'}>
          {shown !== null && (
            <>
              <p className="when">{shown.year}{shown.to > shown.year && `–${shown.to}`}</p>
              <h3>{shown.says}</h3>
              <p className="grey">{[killedSaid({ entry: shown }), shown.more].filter(Boolean).join(' · ')}</p>
              {(before.length > 0 || shown.why.length > 0) && <><h4>What led to it</h4>{before.length > 0 && rows(before)}{shown.why.map((why) => <p key={why} className="why">{why}</p>)}</>}
              {after.length > 0 && <><h4>What it led to</h4>{rows(after)}</>}
              <p className="where">{shown.places.flatMap((iso3) => (spots[iso3] === undefined ? [] : [<a key={iso3} href={countryPath({ name: spots[iso3].name })}>{spots[iso3].name}, past and future</a>]))}{shown.lane === 'machines' && <a href="/century/ai/">What AI does to work</a>}</p>
            </>
          )}
        </div>
        <div className={all ? 'list whole' : 'list'}>
          {owned !== null && <div><h3>{spots[place!]?.name}: {owned.length} events</h3>{rows(owned)}</div>}
          {owned === null && (all ? decades : [decade]).map((from) => { const own = entries.filter((entry) => Math.floor(entry.year / 10) * 10 === from); return <div key={from}><h3>{spanOf(from)}</h3>{rows(all ? own : chiefOf({ entries: own, most: inDecade, each: 1 }))}</div> })}
          {owned === null && <button type="button" className="more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show the heaviest of a decade' : `Show all ${entries.length} events`}</button>}
        </div>
      </div>
    </section>
  )
}
