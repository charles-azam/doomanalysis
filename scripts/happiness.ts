import { execFileSync } from 'node:child_process'
import { countryCode } from '../src/data/places.ts'

const aliases: Record<string, string> = {
  Kosovo: 'XKX',
  'Taiwan Province of China': 'TWN',
  'Hong Kong SAR of China': 'HKG',
  'State of Palestine': 'PSE',
  'Côte d’Ivoire': 'CIV',
  'Republic of Moldova': 'MDA',
  'Republic of Korea': 'KOR',
  Swaziland: 'SWZ',
}

/** Figure 2.1 of the World Happiness Report: each row ends a three-year window. */
export function lifeEvaluations({ book }: { book: string }) {
  const xml = ({ part }: { part: string }) =>
    execFileSync('unzip', ['-p', book, 'xl/' + part + '.xml'], { encoding: 'utf8', maxBuffer: 16e6 })
  const strings = Array.from(xml({ part: 'sharedStrings' }).matchAll(/<si><t>(.*?)<\/t><\/si>/g), (m) => m[1])
  const missing = new Set<string>()
  const values: { id: string; year: number; value: number }[] = []
  for (const match of xml({ part: 'worksheets/sheet1' }).matchAll(
    /<row r="\d+"><c r="A\d+"[^>]*><v>([\d.]+)<\/v><\/c>.*?<c r="C\d+"[^>]*><v>(\d+)<\/v><\/c><c r="D\d+"[^>]*><v>([\d.]+)<\/v>/g,
  )) {
    // The heading row holds string indexes in place of years.
    if (+match[1] < 2000) continue
    const name = strings[+match[2]]
    const id = aliases[name] ?? countryCode({ name })
    if (id) values.push({ id, year: +match[1], value: +match[3] })
    else missing.add(name)
  }
  return { values, missing }
}
