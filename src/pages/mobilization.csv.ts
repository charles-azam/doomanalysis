import { backtest, inputs, register, rules, versions, type Result } from '../atlas/mobilization.ts'
import { commits } from '../atlas/society.ts'

export function GET() {
  const columns = [
    'record', 'iso', 'year', 'input_release', 'input_commit', 'category', 'level', 'low', 'high', 'coders',
    'train_end', 'n_train', 'n_high', 'category_y2', 'level_y2', 'level_y3', 'level_y4', 'prior', 'prior_high',
    ...rules.map(k => 'p_' + k), 'outcome_release', 'event', 'issue_date',
  ]
  const output = [[...columns, 'license', 'documentation'].join(',')]
  function append(values: (string | number | undefined)[]) {
    if (values.length > columns.length) throw Error('Unexpected column count')
    values.length = columns.length
    output.push([...values, 'CC BY-SA 4.0', 'https://doomanalysis.com/mobilization/#method'].join(','))
  }
  for (const version of versions)
    for (const [iso, rows] of Object.entries(inputs[version]))
      for (const row of rows)
        append(['input', iso, row.year, version, commits[version], row.category, row.level, row.low, row.high, row.n])
  function predictions({ record, rows, date }: { record: string; rows: Result[]; date?: string }) {
    for (const r of rows)
      append([record, r.iso, r.year, r.version, commits[r.version], undefined, undefined, undefined, undefined, undefined,
        r.year - 2, r.train, r.totalHigh, r.category, ...r.history, r.prior, r.priorHigh,
        ...rules.map(rule => r.p[rule]), r.label, r.event, date])
  }
  predictions({ record: 'revised', rows: backtest({ archive: false }) })
  predictions({ record: 'archive', rows: backtest({ archive: true }) })
  const book = register()
  predictions({ record: 'issued', date: book.date, rows: book.forecasts.map(row => ({ ...row, label: book.label })) })
  return new Response(output.join('\n') + '\n', { headers: { 'Content-Type': 'text/csv; charset=utf-8' } })
}
