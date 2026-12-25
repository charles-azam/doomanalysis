import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Counted } from '../../model/century/behind-file.ts'
import type { Note } from '../../model/century/notes.ts'
import type { Setup } from '../../model/century/setup.ts'
import type { Fact } from '../../model/century/words.ts'
import type { Core } from './film.ts'
import { reasonOf } from './reasons.ts'
import { countedData, engineData, factBehind } from './runtime.ts'

/** How likely something was and who says so, what led to it in this history, what the number of its dead was drawn from, the fact of today it grows from, the sums for whoever asks, and the way to take it out. */
export function Behind({ note, notes, names, cores, ending = false, telling, onCut, busy, onClose }: { /** In the panel of a country: goes to the passage that tells it, or null where the book says nothing of it. */ telling?: (() => void) | null; /** Whether its author wrote another ending without it. */ ending?: boolean; onClose?: () => void; note: Note; notes: Record<string, Note>; /** The events of the text, with their dead. */ cores: Record<string, Core>; /** The countries as a sentence says them. */ names: Record<string, string>; onCut: (note: Note) => void; busy: boolean }) {
  const [path, setPath] = useState<Note[]>([note])
  const [found, setFound] = useState<{ n: number; fact: Fact | null; setup: Setup; counted: Counted } | null>(null)
  const now = path[path.length - 1]
  useEffect(() => { setPath([note]) }, [note])
  useEffect(() => {
    let wanted = true
    void Promise.all([factBehind({ note: now }), engineData(), countedData()]).then(([fact, setup, counted]) => { if (wanted) setFound({ n: now.n, fact: fact, setup: setup, counted: counted }) })
    return () => { wanted = false }
  }, [now])
  const fact = found?.n === now.n ? found.fact : null
  const reason = useMemo(() => (found?.n === now.n ? reasonOf({ note: now, dead: cores[now.n]?.dead, counted: found.counted, fact: found.fact, setup: found.setup, names: names }) : null), [found, now, cores, names])
  // What the model drew is in the sentence above; here stand the events of this future.
  const causes = now.because.filter((cause) => cause.n >= 0 || now.type === 'warming')
  const source = fact?.source && <a className="source" href={fact.source.url} target="_blank" rel="noreferrer">{fact.source.title}</a>
  const listed = (all: Note['because']): ReactNode => <ul>{all.map((cause) => <li key={cause.n}>{notes[cause.n] ? <button type="button" onClick={() => setPath([...path, notes[cause.n]])}><span className="when">{cause.year}</span>{cause.label}</button> : <span><span className="when">{cause.year}</span>{cause.label}</span>}</li>)}</ul>
  return (
    <aside className="behind">
      <p className="name"><span className="when">{now.year}</span>{now.label}{path.length > 1 && <button type="button" className="act" onClick={() => setPath(path.slice(0, -1))}>Back</button>}{path.length === 1 && onClose && <button type="button" className="act" onClick={onClose}>Close</button>}</p>
      {telling === null && path.length === 1 && <p className="grey">Not told in this history.</p>}
      {reason?.says && <p className="says">{reason.says}</p>}
      {reason?.set && <div><h3>Who gives the chance</h3><p>{reason.set}</p></div>}
      {causes.length > 0 && <div><h3>In this future it follows from</h3>{listed(causes)}</div>}
      {now.before && <div><h3>The two fought before</h3>{listed(now.before)}</div>}
      {reason?.died && <div><h3>How many die</h3><p>{reason.died}</p></div>}
      {reason?.wins && <div><h3>Who wins</h3><p>{reason.wins}</p></div>}
      {reason?.today && <div><h3>Known today</h3><p>{reason.today}{reason.more === null && source && <> {source}</>}</p></div>}
      {reason?.more && <details><summary>More</summary><p>{reason.more} {source}</p></details>}
      {reason?.how && <details><summary>How</summary><p>{reason.how} {source}</p></details>}
      {reason && !reason.today && !reason.how && source && <p>{source}</p>}
      {telling && path.length === 1 && <button type="button" className="act" onClick={telling}>Read it in the text</button>}
      {now.cut && <button type="button" className="act" disabled={busy} onClick={() => onCut(now)}>{busy ? 'Running the century without it…' : ending && now === note ? 'Take it out, and read the other ending' : 'Take it out of history'}</button>}
    </aside>
  )
}
