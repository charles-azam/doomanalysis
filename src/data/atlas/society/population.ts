import { book } from './books.ts'
import type { PopulationBook } from '../../../model/society/population.ts'

export const population = book<PopulationBook>({ name: 'population' })
