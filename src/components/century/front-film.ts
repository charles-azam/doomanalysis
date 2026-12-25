import type { Beat, Core, Stop, Volume } from './film.ts'
import type { Struck } from './tolls.ts'
import type { BookData } from '../../model/century/telling.ts'

/** One future as the globe of the front page plays it: without its text. */
export type FrontFilm = {
  seed: number; data: Pick<BookData, 'ids' | 'scenes' | 'stops'>; shades: string; /** The life score of the world, by year from 2025. */ life: number[]
  struck: Struck[]; beats: Beat[]; cores: Record<string, Core>
}
/** Events the film stops at. */
const most = 10
export function frontFilm({ volume }: { volume: Volume }): FrontFilm {
  const beats = [...volume.film].sort((a, b) => a.rank - b.rank).slice(0, most).sort((a, b) => a.year - b.year), { ids, stops, shades, world, book } = volume.data
  return {
    seed: book.seed, data: { ids: ids, scenes: [], stops: stops }, shades: shades, life: world.life.map(Math.round), struck: volume.struck,
    beats: beats.map((beat) => ({ ...beat, told: null })), cores: Object.fromEntries(beats.map((beat) => [beat.n, volume.cores[beat.n]]).filter(([, core]) => core !== undefined)),
  }
}

/** The film as stops: today, each event, and 2100 or the year in which the record breaks off. */
export function frontReel({ film }: { film: FrontFilm }): Stop[] {
  const reel: Stop[] = [{ at: 0, hold: 2.4, year: 2025, places: film.beats[0]?.places ?? [], beat: null }], until = film.data.stops ?? 2100
  const add = (stop: Omit<Stop, 'at'>): void => { const last = reel[reel.length - 1]; reel.push({ ...stop, at: last.at + last.hold + 1.2 }) }
  for (const beat of film.beats.filter((entry) => entry.year < until)) add({ hold: 3.4, year: beat.year, places: beat.places, beat: beat })
  const final = film.beats.find((beat) => beat.year === until) ?? null
  add({ hold: 4.5, year: until, places: final?.places ?? reel[reel.length - 1].places, beat: final })
  return reel
}
