import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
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
export const deepModelFile = read<{ date: string; judge: string; futures: number; model: DeepModel; reproduced: DeepReproduced[] }>('src/data/deep/model.json')
export type CountryOverview = {
  iso3: string
  /** Over the dealt futures: how often it was ruined, at war, touched; its grades in 2100; the countries whose events reached it most. */
  hits: Record<'ruined' | 'war' | 'touched' | 'spared', number>
  grades: number[]
  from: { iso3: string; count: number }[]
}
export const deepCountries = read<{ futures: number; countries: CountryOverview[] }>('public/deep/countries.json')
