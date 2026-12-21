import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { workbook, baseYear, lastAccount, labels } from '../src/data/atlas/france.ts'

const cache = process.env.ATLAS_CACHE ?? join(tmpdir(), 'doom-atlas')
mkdirSync(cache, { recursive: true })
const file = join(cache, 'fr.xlsx')
if (!existsSync(file) || process.argv.includes('--refresh'))
  execFileSync('curl', ['-fsSL', '--retry', '2', '--max-time', '90', workbook, '-o', file])
const xml = (part: string) =>
  execFileSync('unzip', ['-p', file, 'xl/' + part + '.xml'], { encoding: 'utf8', maxBuffer: 5e6 })
const strings = Array.from(
  xml('sharedStrings')
    .replaceAll('<t/>', '<t></t>')
    .matchAll(/<si><t[^>]*>(.*?)<\/t><\/si>/g),
  (m) => m[1],
)
function read({ page, title }: { page: number; title: string }) {
  const rows: Record<string, number[]> = {}
  const data = xml('worksheets/sheet' + page)
  const years = Array.from({ length: lastAccount - baseYear + 1 }, (_, i) => baseYear + i)
  let columns: string[] = []
  for (const m of data.matchAll(/<row r="(\d+)"[^>]*>(.*?)<\/row>/g)) {
    const cells = new Map(
      Array.from(
        m[2].matchAll(/<c r="([A-Z]+)\d+"[^>]* t="(\w+)"[^>]*><v>([^<]*)<\/v><\/c>/g),
        (c) => [c[1], c[2] === 's' ? strings[+c[3]] : c[3]] as const,
      ),
    )
    if (m[1] === '1' && !cells.get('A')?.startsWith(title)) throw Error('Wrong INSEE table')
    if (m[1] === '4') {
      columns = years.map((year) => {
        const column = [...cells].find(([, v]) => Number(v) === year)?.[0]
        if (!column) throw Error('Missing year ' + year)
        return column
      })
    }
    const code = [...cells.values()][0]
    if (!code || !/^A\d+_|^_T$/.test(code)) continue
    const values = columns.map((col) => Number(cells.get(col) || NaN))
    if (values.length !== years.length || !values.every(Number.isFinite) || rows[code] || !labels[code])
      throw Error('Unexpected row ' + code)
    rows[code] = values
  }
  if (Object.keys(rows).length !== Object.keys(labels).length) throw Error('Unexpected number of branches')
  return rows
}
const current = read({ page: 1, title: '6.201' }),
  real = read({ page: 3, title: '6.202' })
writeFileSync(
  'src/data/atlas/france-branches.json',
  JSON.stringify(Object.fromEntries(Object.keys(current).map((id) => [id, { current: current[id], real: real[id] }]))) +
    '\n',
)
console.log('INSEE 2005–25 · total current €bn', current._T.at(-1))
