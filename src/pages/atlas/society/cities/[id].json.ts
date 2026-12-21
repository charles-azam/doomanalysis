import { book, profiles } from '../../../../data/atlas/society/books.ts'
import type { CityBook } from '../../../../model/society/cities.ts'

const data = book<CityBook>({ name: 'cities' })

export function getStaticPaths() {
  return [...profiles(), { params: { id: 'WLD' } }]
}

export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(id === 'WLD' ? Object.values(data).flat() : (data[id] ?? []))
}
