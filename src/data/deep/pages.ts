import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DeepFutureFile } from '../../model/chronicle.ts'
import type { DeepModel, DeepReproduced } from '../../model/deep.ts'
import type { ShownCatalogue } from './display.ts'

/**
 * The deep futures as the pages read them at build time: what `npm run futures` wrote. Null before it has run, or in
 * a mock preview (a mock preview shows no chance from Jev that it did not give).
 */
const read = <T>(path: string): T | null => {
  const full = join(process.cwd(), path)
  return process.env.DOOM_MOCK === '1' || !existsSync(full) ? null : (JSON.parse(readFileSync(full, 'utf8')) as T)
}
export const deepCatalogue = read<ShownCatalogue>('public/deep/catalogue.json')
/**
 * In how many dealt futures each war or breakdown under way in 2025 comes to its end. `happened` in the catalogue counts
 * what begins and leaves these at zero, so their ends are counted in the files of the futures themselves.
 */
export const endedIn = (): Map<string, number> => {
  const folder = join(process.cwd(), 'public/deep/futures'), counts = new Map<string, number>()
  if (deepCatalogue === null || !existsSync(folder)) return counts
  for (const name of readdirSync(folder).filter((file) => file.endsWith('.json'))) {
    const { events } = JSON.parse(readFileSync(join(folder, name), 'utf8')) as Pick<DeepFutureFile, 'events'>
    for (const id of new Set(events.filter((event) => event.ends).map((event) => event.id))) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}
export const deepModelFile = read<{ date: string; judge: string; futures: number; model: DeepModel; reproduced: DeepReproduced[] }>('src/data/deep/model.json')
export type CountryOverview = {
  iso3: string
  /** Over the dealt futures: how often it was ruined, at war, touched; its grades in 2100; the countries whose events reached it most. */
  hits: Record<'ruined' | 'war' | 'touched' | 'spared', number>
  grades: number[]
  from: { iso3: string; count: number }[]
}
export const deepCountries = read<{ futures: number; countries: CountryOverview[] }>('public/deep/countries.json')
