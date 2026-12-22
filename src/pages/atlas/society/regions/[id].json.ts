import { profiles } from '../../../../data/atlas/society/books.ts'
import { regionFile, sheets } from '../../../../data/atlas/society/region-files.ts'

export function getStaticPaths() {
  const states = Object.keys(sheets).filter((key) => /^US\d{2}$/.test(key))
  return [...profiles(), ...states.map((id) => ({ params: { id } }))]
}

export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(regionFile({ id }))
}
