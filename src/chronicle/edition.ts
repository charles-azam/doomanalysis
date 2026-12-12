import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { byISO } from '../atlas/data.ts'
import inputs from '../../research/astra/edition-one/packet.json' with { type: 'json' }
import { threads, chapter, parseReports, desks, type Edition, type Reports } from './story.ts'
export const dir = 'research/astra/edition-one/'
export const content = (file: string) => readFileSync(dir + file, 'utf8')
export const digest = (file: string) => createHash('sha256').update(content(file)).digest('hex')
export function loadEdition(): Edition {
  const places = new Set(inputs.places.split(' '))
  const locations = Object.fromEntries(
    [...places].map((iso) => {
      if (!byISO[iso]?.point) throw Error('Missing location ' + iso)
      return [iso, byISO[iso]]
    }),
  )
  const book = new Set<string>()
  const stories = Object.fromEntries(
    threads.map((thread) => [thread, chapter({ book, background: inputs.threads[thread], thread, places, raw: content(thread + '.psv') })]),
  ) as Edition['stories']
  const reports = Object.fromEntries(desks.map((pair) => [pair, parseReports({ pair, book, raw: content(pair + '.psv') })])) as Reports
  return { stories, reports, background: inputs.threads, locations }
}
