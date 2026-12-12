import {
  campaigns,
  countryYears,
  extra,
  fields,
  evaluate,
  rules,
  society,
  studies,
  type SocietyYear,
} from '../atlas/society.ts'
import { first } from '../atlas/conflict.ts'

export function GET() {
  const attributes = [...fields, ...extra, 'growth', 'prices'] as const
  const headers = [
    'record',
    'iso',
    'year',
    'input_release',
    'label_release',
    ...attributes,
    'mec_start_ids',
    'train_end',
    'n_train',
    'event',
    'latest_category',
    'activity_y2',
    'activity_y3',
    'activity_y4',
    'party_y3',
    'business_y3',
    'mobilization_y2',
    'power_y2',
    'polarization_y2',
    'asinh_growth_y2',
    'asinh_prices_y2',
    'mec_y2',
    'mec_y3',
    'mec_y4',
    ...rules.map((k) => 'p_' + k),
  ]
  const output = [[...headers, 'license', 'documentation'].join(',')]
  function append(values: (string | number | undefined)[]) {
    if (values.length > headers.length) throw Error('Unexpected width')
    values.length = headers.length
    output.push([...values, 'CC BY-SA 4.0', 'https://doomanalysis.com/society/#method'].join(','))
  }
  for (const iso of Object.keys(society)) {
    for (const row of countryYears({ iso })) {
      const starts =
        row.year >= (first[iso] ?? 1989) && row.year <= 2018 && campaigns[iso]
          ? campaigns[iso]
              .filter(([year]) => row.year === year)
              .map(([, id]) => id)
              .join('|') || 'none'
          : undefined
      append([
        'history',
        iso,
        row.year,
        16,
        undefined,
        ...attributes.map((k) => row[k as keyof SocietyYear | 'growth' | 'prices']),
        starts,
      ])
    }
  }
  for (const study of studies) {
    const { scored, missing } = evaluate({ study })
    for (const row of [...scored, ...missing]) {
      const { iso, target, version, history, social, elite, economic, p, cutoff, train, category } = row
      const result = 'event' in row ? Number(row.event) : undefined
      append([
        study,
        iso,
        target,
        version,
        study === 'archive' ? version + 2 : study === 'campaign' ? 'MEC3' : 16,
        ...attributes.map(() => undefined),
        undefined,
        cutoff,
        train,
        result,
        category,
        history[0],
        history[1],
        history[2],
        ...elite,
        ...social,
        economic[0],
        economic[1],
        history[3],
        history[4],
        history[5],
        ...rules.map((k) => p[k]),
      ])
    }
  }
  return new Response(output.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="society.csv"' },
  })
}
