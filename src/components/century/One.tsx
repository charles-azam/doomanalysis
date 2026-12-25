import { useState } from 'react'
import type { Spot } from './BookGlobe.tsx'
import type { Example } from './opened.ts'
import { World } from './pictures/World.tsx'
import { pageOf } from './shelf.ts'

/** One event of one history, for a stranger to strike out: the world of that year and one moment of the book, as they are, and at a press as they are without the event. */
export function One({ example, ids, spots }: { example: Example; /** The countries in the order of the engine. */ ids: string[]; spots: Record<string, Spot> }) {
  const { seed, key, title, says, year, event } = example
  const [out, setOut] = useState(false)
  const now = out ? example.now : example.was
  const colours = Object.fromEntries(ids.flatMap((iso3, i) => (spots[iso3] ? [[spots[iso3].numeric, now.colours[i]]] : [])))
  return (
    <section className={`century-one${out ? ' out' : ''}`} aria-labelledby="century-one">
      <h2 id="century-one">Strike one event out of a century, and read what happens instead</h2>
      <p>{says}</p>
      <div>
        <World colours={colours} turn={[18, 14]} label={`The world in ${year} ${out ? 'without' : 'with'} the event`} />
        <div>
          <header>
            <h3><span>{year}: {event}</span></h3>
            <button type="button" className="go" aria-pressed={out} onClick={() => setOut(!out)}>{out ? 'Put it back' : 'Strike it out'}</button>
            <p>{now.world}</p>
          </header>
          {/* Both texts lie on one place, so that nothing below them moves. */}
          <div className="both" aria-live="polite">{([[example.was.text, !out], [example.now.text, out]] as const).map(([text, shown], k) => <blockquote key={k} aria-hidden={!shown}>{text}</blockquote>)}</div>
          <p className="grey">From “{title}”. <a className="act" href={`${pageOf(seed)}?without=${encodeURIComponent(key)}#struck`}>{out ? 'Read on without it' : 'Open the book with it struck out'}</a></p>
        </div>
      </div>
    </section>
  )
}
