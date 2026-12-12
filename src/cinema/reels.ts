import { globalPlots } from './global.ts'
import { leads } from './lead.ts'
import { civic } from './civic.ts'
import { living } from './living.ts'
import { industry } from './industry.ts'
import { ecology } from './ecology.ts'
import type { Plot, Scene } from './story.ts'
import { stressRuns, type Place } from './model.ts'

const families = [leads, industry, ecology, civic, living]
const mainline = globalPlots
const supporting = families.flat()
export const plots = [...supporting, ...mainline]
export type Reel = { id: number; seed: number; title: string; threads: number[] }
/** All stories have a fixed slot. Each reel mixes three local fields with one international plot. */
export function archive({ places }: { places: Place[] }) {
  const { runs, counts } = stressRuns({ places })
  const ordered = runs.sort((a, b) => a.sum - b.sum || a.seed - b.seed)
  const uses = supporting.map(() => 0)
  const reels = Array.from({ length: 100 }, (_, i) => {
    const lead = (i * 17) % supporting.length
    const global = supporting.length + (i % mainline.length)
    const threads = [lead, global]
    uses[lead]++
    while (threads.length < 4) {
      const prior = threads.map((id) => plots[id])
      const hosts = new Set(prior.flatMap((p) => p.scenes.map((s) => s[0])))
      const candidates = supporting
        .flatMap((plot, id) => {
          if (families.some((f) => f.includes(plot) && prior.some((p) => f.includes(p)))) return []
          const overlap = plot.scenes.filter((s) => hosts.has(s[0])).length
          return [{ id, overlap, tie: (id * 11 + i * 23) % supporting.length }]
        })
        .sort((a, b) => uses[a.id] - uses[b.id] || a.overlap - b.overlap || a.tie - b.tie)
      threads.push(candidates[0].id)
      uses[candidates[0].id]++
    }
    const seed = ordered[Math.floor(((((i * 73 + 51) % 100) + 0.5) * ordered.length) / 100)].seed
    return { id: i + 1, seed, title: plots[global].name + ' / ' + plots[lead].name, threads }
  })
  const histogram = Array.from({ length: ordered.at(-1)!.sum + 1 }, (_, i) => runs.filter((r) => r.sum === i).length)
  return { reels, histogram, counts }
}
export function unfold({ reel, library }: { reel: Reel; library: Plot[] }): Scene[] {
  return Array.from({ length: 24 }, (_, i) => {
    const chapter = Math.floor(i / 4)
    const slot = chapter === 5 ? [0, 2, 3, 1][i % 4] : i % 4
    const plot = library[reel.threads[slot]]
    const [iso, motif, headline, story, measure, change] = plot.scenes[chapter]
    return { iso, motif, headline, story, measure, change, chapter: chapter + 1, thread: plot.name, year: 2027 + i }
  })
}
