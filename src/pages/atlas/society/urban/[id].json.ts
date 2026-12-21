import { book, profiles } from '../../../../data/atlas/society/books.ts'
import { urbanFrame, urbanYears, type UrbanBook } from '../../../../model/society/urban.ts'

const data = book<UrbanBook>({ name: 'urban' })

export function getStaticPaths() {
  return [...profiles(), { params: { id: 'WLD' } }, ...urbanYears.map((year) => ({ params: { id: String(year) } }))]
}

export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(data[id] ?? urbanFrame({ book: data, year: Number(id) }))
}
