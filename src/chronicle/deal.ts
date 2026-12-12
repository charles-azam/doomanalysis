import { count, first, last, threads, type Bookmark } from './story.ts'

// Each subject leads 32 films. Each of its two openings appears in 16.
export function opening({ film }: { film: number }): Bookmark {
  const bits = film - 1
  const thread = threads[(bits ^ (bits >> 4)) & 7]
  return { film, thread, year: first, country: '' }
}

// Sample from a finite deck rather than retrying a draw in a loop.
export function deal({ previous, random }: { previous: number; random: number }): Bookmark {
  const recent = Number.isInteger(previous) && previous >= 1 && previous <= count ? opening({ film: previous }) : null
  const choices = Array.from({ length: count }, (_, i) => opening({ film: i + 1 })).filter((row) => row.thread !== recent?.thread)
  return choices[Math.floor(random * choices.length)]
}

export function fresh({ search, hash }: { search: string; hash: string }) {
  const params = new URLSearchParams(search)
  return !hash && !['film', 'year', 'country', 'story', 'metric', 'future', 'place'].some((k) => params.has(k))
}

export function advance(mark: Bookmark): Bookmark {
  return { ...mark, year: Math.min(last, mark.year + 1), thread: mark.year === first && !mark.country ? 'world' : mark.thread }
}
