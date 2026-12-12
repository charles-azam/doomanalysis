import { readFileSync } from 'node:fs'

export type RightQuestion = { id: string; label: string; question: string; sheet: string; code: string }
export type RightAnswer = { value: boolean | null; basis: string; cell: string; basisCell: string }
export type LawCountry = { name: string; sourceISO: string; answers: Record<string, RightAnswer> }
export type Rights = {
  source: string
  url: string
  download: string
  method: string
  catalog: string
  license: string
  terms: string
  sha256: string
  edition: number
  published: string
  retrieved: string
  year: number
  asOf: string
  questions: RightQuestion[]
  countries: Record<string, LawCountry>
}

// Keep the full set of legal citations on the server. An absent country is outside the WBL sample.
export const rights = JSON.parse(readFileSync('src/data/atlas/rights.json', 'utf8')) as Rights
