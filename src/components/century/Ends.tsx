import { useMemo, type ReactNode } from 'react'
import type { Spot } from './BookGlobe.tsx'
import { twoOf, type Page } from './ends.ts'
import type { Volume } from './film.ts'
import { World } from './pictures/World.tsx'
import { coloursIn, crowd } from './tolls.ts'
import { namedIn } from './voices.ts'

/** A century at one of its years, for a small map: every country in its colour then, and the world in three figures. */
export type End = { volume: Pick<Volume, 'data' | 'struck'>; shades: Uint8Array; year: number; /** What stands over the map. */ head: ReactNode }

function Side({ end, spots }: { end: End; spots: Record<string, Spot> }) {
  const { volume: { data, struck }, shades, year } = end, over = data.stops !== null && year > data.stops, at = year - 2025
  const colours = useMemo(() => {
    const all = coloursIn({ shades: shades, struck: struck, count: data.ids.length, year: year, stops: data.stops })
    return Object.fromEntries(data.ids.flatMap((iso3, i) => (spots[iso3] ? [[spots[iso3].numeric, all[i].color]] : [])))
  }, [data, struck, shades, year, spots])
  const figures = over ? `Over half of humanity died in ${data.stops}. ${crowd({ count: data.world.people[data.stops! - 2025] * 1e9 }).replace(/^./, (letter) => letter.toUpperCase())} people were left.` : `${data.world.people[at].toFixed(1)} billion people, $${Math.round(data.world.income[at] / 365).toLocaleString('en-US')} a day each, life score ${Math.round(data.world.life[at])}`
  return (
    <figure>
      <figcaption><h3>{end.head}</h3><p>{figures}</p></figcaption>
      <World colours={colours} label={over ? `The world in ${year}, black: the record has stopped` : `The world in ${year}, each country in the colour of its life score`} />
    </figure>
  )
}
/** The whole world twice: today and in 2100, or in 2100 with an event and without it. */
export const Worlds = ({ ends, spots }: { ends: [End, End]; spots: Record<string, Spot> }) => <section className="worlds" aria-label="The world at both ends">{ends.map((end, k) => <Side key={k} end={end} spots={spots} />)}</section>

const Text = ({ page, tint, speakers }: { page: Page; tint: (content: string) => string; speakers: Map<string, string> }) => page.map((lines, k) => { const names = namedIn({ lines: lines.map(({ voice, parts }) => ({ voice: voice, text: parts.map(({ text }) => text).join('') })), speakers: speakers }); return (
  <p key={k} className={tint(lines.map((line) => line.parts.map(({ text }) => text).join('')).join('\n'))}>
    {lines.map(({ voice, parts }, at) => <span key={at} className={lines.length > 1 ? `line ${voice}` : undefined}>{names[at] && <span className="who">{names[at]}</span>}{parts.map(({ text, marked }, n) => (marked ? <mark key={n}>{text}</mark> : text))}</span>)}
  </p>
) })
/** The last page of a history and the one its author wrote for a century without the event, whole and side by side, each under its world. */
export function Twice({ speakers, alike, ends, spots, was, now, label, year, tint, children }: {
  /** Who says each reply (voices.ts). */ speakers: Map<string, string>; /** The two worlds in one line, in the place of two maps that look the same. */ alike: string | null; ends: [End, End]; spots: Record<string, Spot>; /** The paragraphs of the two pages. */ was: string[]; now: string[]
  /** The event that is out. */ label: string; year: number; /** The colour of a paragraph, in a book whose keepers write in inks of their own. */ tint: (content: string) => string
  /** What a reader can do with it. */ children: ReactNode
}) {
  const two = useMemo(() => twoOf({ was: was, now: now }), [was, now])
  return (
    <section className="twice" aria-labelledby="twice">
      <h2 id="twice">The last page, twice</h2>
      <p className="grey">With and without “{label}”, {year}.{alike !== null && ` ${alike}`}</p>
      <div>{ends.map((end, k) => <div key={k}>{alike === null ? <Side end={end} spots={spots} /> : <h3>{k === 0 ? 'As it was' : 'Without it'}</h3>}<Text page={k === 0 ? two.was : two.now} tint={tint} speakers={speakers} /></div>)}</div>
      {two.marked !== null && <p className="grey small"><mark>Marked</mark>: {two.marked === 'same' ? 'the sentences that stand on both pages.' : 'the sentences that stand on one page only.'}</p>}
      <p className="acts">{children}</p>
    </section>
  )
}
