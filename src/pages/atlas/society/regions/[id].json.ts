import { book, profiles } from '../../../../data/atlas/society/books.ts'
import type { RegionalBook } from '../../../../model/society/regions.ts'

const data = book<RegionalBook>({ name: 'regions' })

export function getStaticPaths() {
  const states = Object.keys(data).filter((key) => /^US\d{2}$/.test(key))
  return [...profiles(), ...states.map((id) => ({ params: { id } }))]
}

export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(data[id] ?? {})
}
