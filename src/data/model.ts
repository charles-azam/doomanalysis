import type { Stored } from '../model/ask.ts'
import type { ModelFile } from '../model/futures.ts'
import jev from './answers/jev.json' with { type: 'json' }
import real from './model.json' with { type: 'json' }

/**
 * The simulation and the answers behind it, as the pages read them.
 * With DOOM_MOCK=1 (previews only) the made-up answers stand in, and every page says so.
 */
export const isMock = process.env.DOOM_MOCK === '1'
export const modelFile: ModelFile = isMock ? ((await import('./model.mock.json')).default as unknown as ModelFile) : (real as unknown as ModelFile)
export const stored: Record<string, Stored> = isMock ? (await import('../../tests/fixtures/mock-answers.ts')).mockStored : (jev.answers as Record<string, Stored>)
export const judge = { name: 'Jev', model: jev.model, date: isMock ? null : (jev.date as string | null) }
