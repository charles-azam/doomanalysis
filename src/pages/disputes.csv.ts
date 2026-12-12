import { cases, docket, source, topics } from '../atlas/disputes.ts'

export function GET() {
  const columns = ['ds_no', 'init_date', 'complainants', 'respondent', 'topic_code', 'main_issue', 'hs1996_chapters', 'docket', 'credit', 'license', 'workbook']
  const rows = cases.map(row => [
    row.id, row.date, row.complainants.join('|'), row.respondent, row.topic, topics[row.topic],
    row.chapters.join('|'), docket(row.id), 'Bown and Reynolds (2014) / World Bank', 'CC BY 4.0', source,
  ].map(v => '"' + String(v).replaceAll('"', '""') + '"').join(','))
  return new Response([columns.join(','), ...rows].join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="disputes.csv"' },
  })
}
