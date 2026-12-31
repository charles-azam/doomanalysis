import { useMemo, useState } from 'react'
import { killedSaid, type Entry } from '../../model/century/chronicle.ts'
import { opening } from '../../model/century/clock.ts'

/** An event has a line of its own from this weight, about a war of two small states, or from these dead. The others of its year share the lines under it. */
const loud = 45, deadly = 100_000
const mains = 5, others = 4

/**
 * What has happened so far in the future being played, the year of the globe first: its main events in large, the others in small. A press on one turns the globe to it
 * and says what led to it. It holds only what is before the year of the globe, so that the reader sees the century come.
 */
export function Years({ entries, fought, year, chosen, onChoose, onHold }: { entries: Entry[]; /** The wars of today, by their countries. */ fought: string[]; year: number; /** The entry the reader has pressed. */ chosen: Entry | null; onChoose: (entry: Entry) => void; /** Whether the mouse rests on the list, which holds the film. */ onHold: (held: boolean) => void }) {
  const [open, setOpen] = useState<number | null>(null)
  const byNumber = useMemo(() => new Map(entries.map((entry) => [entry.n, entry])), [entries])
  const years = useMemo(() => {
    const all = new Map<number, Entry[]>()
    for (const entry of entries) all.set(entry.year, [...(all.get(entry.year) ?? []), entry])
    return [...all].map(([at, own]) => ({ year: at, own: own.toSorted((a, b) => b.weight - a.weight) })).sort((a, b) => b.year - a.year)
  }, [entries])
  const line = (entry: Entry) => <button type="button" className={entry === chosen ? 'on' : undefined} aria-pressed={entry === chosen} onClick={() => onChoose(entry)}>{entry.says}</button>
  const more = ({ entry, main }: { entry: Entry; /** Its dead already stand beside it. */ main: boolean }) => {
    const from = entry.from.flatMap((n) => byNumber.get(n) ?? []), said = [entry.to > entry.year && `until ${entry.to}`, !main && killedSaid({ entry: entry }), entry.more].filter(Boolean).join(' · ')
    return (
      <div className="told">
        {said !== '' && <span>{said}</span>}
        {(from.length > 0 || entry.why.length > 0) && <span>What led to it: {from.map((cause, at) => <span key={cause.n}>{at > 0 && ' · '}{line(cause)} {cause.year}</span>)}{entry.why.map((why, at) => <span key={why}>{(at > 0 || from.length > 0) && ' · '}{why}</span>)}</span>}
      </div>
    )
  }
  const past = years.filter((block) => block.year <= year)
  return (
    <ol className="years-list" onPointerEnter={(event) => { if (event.pointerType === 'mouse') onHold(true) }} onPointerLeave={() => onHold(false)}>
      {past.map(({ year: at, own }) => {
        const first = own.filter(({ weight, dead }) => weight >= loud || dead >= deadly).slice(0, mains), rest = own.filter((entry) => !first.includes(entry)), shown = open === at || (chosen !== null && rest.indexOf(chosen) >= others) ? rest : rest.slice(0, others)
        return (
          <li key={at} className={at === year ? 'now' : undefined}>
            <b>{at}</b>
            <div>
              {first.map((entry) => <div key={entry.n} className="main"><i className={entry.dead < 1000 ? 'none' : undefined} />{line(entry)}{entry.dead >= 1000 && <small>{killedSaid({ entry: entry })}</small>}{entry === chosen && more({ entry: entry, main: entry.dead >= 1000 })}</div>)}
              {shown.length > 0 && (
                <p>
                  {shown.map((entry, k) => <span key={entry.n}>{k > 0 && ' · '}{line(entry)}</span>)}
                  {shown.length < rest.length && <> · <button type="button" className="rest" onClick={() => setOpen(at)}>{rest.length - shown.length} more</button></>}
                </p>
              )}
              {chosen !== null && rest.includes(chosen) && more({ entry: chosen, main: false })}
            </div>
          </li>
        )
      })}
      <li className={past.length === 0 ? 'now' : undefined}><b>Today</b><div><div className="main"><i />As {opening} begins, {fought.length} wars are being fought</div><p>{fought.join(' · ')}</p><p>Those that killed 1,000 or more in battle from January to November 2026, by the count of <a href="https://ucdp.uu.se/downloads/">Uppsala</a></p></div></li>
    </ol>
  )
}
