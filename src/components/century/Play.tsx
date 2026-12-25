import type { Spot } from './BookGlobe.tsx'
import { World } from './pictures/World.tsx'

/** The way to the game of the last day of 2000: its question, and the world of that day with the countries hatched where there was fighting already. */
export function Play({ fighting, spots }: { fighting: string[]; spots: Record<string, Spot> }) {
  const colours = Object.fromEntries(Object.entries(spots).map(([iso3, spot]) => [spot.numeric, fighting.includes(iso3) ? 'url(#century-fought)' : '#e2e2da']))
  return (
    <a className="century-play" href="/century/2000/">
      <svg className="defined" width="0" height="0" aria-hidden="true"><defs><pattern id="century-fought" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff" /><rect width="2" height="6" fill="#85857e" /></pattern></defs></svg>
      <World colours={colours} turn={[32, 16]} label="The world on the last day of 2000, hatched where there was fighting" />
      <span><b>It is the last day of 2000. Name five countries where fighting will begin.</b><small>Hatched: fighting already. The engine behind these futures has named its five.</small></span>
      <span className="go">Play</span>
    </a>
  )
}
