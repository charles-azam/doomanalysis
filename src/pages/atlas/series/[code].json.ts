import { join, readArchive, seriesFile, shown } from '../../../data/atlas/history.ts'
import { seriesPath } from '../../../model/atlas-history.ts'

const archive = readArchive({ path: 'src/data/atlas/history.json.gz' })
const joined = join({ archive })
const names = new Map(shown.map((code) => [seriesPath({ code }).split('/').at(-1)!.replace(/\.json$/, ''), code]))
export function getStaticPaths() {
  return [...names.keys()].map((code) => ({ params: { code } }))
}
export function GET({ params }: { params: { code: string } }) {
  return Response.json(seriesFile({ code: names.get(params.code)!, archive, joined }))
}
