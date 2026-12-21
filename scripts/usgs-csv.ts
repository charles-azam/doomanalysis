import { readFileSync } from 'node:fs'
export function* csv(file: string) {
  const input = readFileSync(file, file.endsWith('/mcs.csv') ? 'latin1' : 'utf8')
  let cells: string[] = [],
    field = '',
    quoted = false
  for (let i = 0; i <= input.length; i++) {
    const c = input[i] ?? '\n'
    if (c === '"') {
      if (quoted && input[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && (c === ',' || c === '\n')) {
      cells.push(field.trim().replaceAll('\u00a0', ' '))
      field = ''
      if (c === '\n') {
        if (cells[0]) yield cells
        cells = []
      }
    } else field += c
  }
  if (quoted) throw Error('Malformed CSV ' + file)
}
