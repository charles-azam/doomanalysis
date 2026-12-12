import {
  first,
  count,
  threads,
  desks,
  compile,
  newspaper,
  readBookmark,
  inPlace,
  type Edition,
  type Bookmark,
  type EventLine,
} from './story.ts'
import { opening } from './deal.ts'
import { finish } from './threshold.ts'
export const end = finish
export const length = end - first + 1

// Same numbered histories as the century edition, with no later events in the player's data.
export function through2050(edition: Edition): Edition {
  const stories = { ...edition.stories },
    reports = { ...edition.reports }
  for (const key of threads) stories[key] = stories[key].map((reel) => reel.filter((e) => e.year <= end))
  for (const key of desks) reports[key] = reports[key].filter((r) => r.year <= end)
  return { ...edition, stories, reports }
}
export function programme({ edition, film }: { edition: Edition; film: number }) {
  const result = compile({ stories: edition.stories, film })
  if (result.frames.length !== length) throw Error('Use the 2050 edition')
  const news = newspaper({ film, reports: edition.reports, frames: result.frames })
  if (news.length !== length) throw Error('Missing world headlines')
  return { ...result, news }
}

// Give all eight subjects a turn as lead in each eight-year stretch. This is presentation order only.
export function leadStory({ film, year }: { film: number; year: number }) {
  const start = opening({ film }).thread
  return threads[(threads.findIndex((t) => t === start) + 3 * (year - first)) % threads.length]
}
export function contextPlace({ line, country }: { line: EventLine; country: string }) {
  return country && line.other === country ? country : line.origin
}
export function countryFilms({ edition, country }: { edition: Edition; country: string }) {
  const includes = threads.map((t) => edition.stories[t].map((reel) => reel.some((line) => inPlace({ iso: country, line }))))
  return Array.from({ length: count }, (_, i) => i + 1).filter((film) => includes.some((choices, i) => choices[((film - 1) >> i) & 1]))
}
export function initialScene({ edition, search, random }: { edition: Edition; search: string; random: number }): Bookmark {
  const params = new URLSearchParams(search)
  const scene = readBookmark({ search, locations: edition.locations, draw: 1 + Math.floor(random * count) })
  if (scene.year > end) scene.year = end
  if (scene.country && !params.has('year')) {
    if (!params.has('film')) {
      const choices = countryFilms({ edition, country: scene.country })
      scene.film = choices[Math.floor(random * choices.length)] ?? scene.film
    }
    const firstLocal = programme({ edition, film: scene.film }).byPlace.get(scene.country)?.[0]
    if (firstLocal) return { ...scene, year: firstLocal.year, thread: firstLocal.thread }
  }
  if (!params.has('story')) scene.thread = leadStory(scene)
  return scene
}
export function sceneURL({ film, year, thread, country }: Bookmark) {
  const params = new URLSearchParams({ film: String(film), year: String(year), story: thread })
  if (country) params.set('country', country)
  return '/?' + params
}
