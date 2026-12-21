import { book, profiles } from '../../../../data/atlas/society/books.ts'
import { protectionProfile, type ProtectionBook } from '../../../../model/society/protection.ts'
const data = book<ProtectionBook>({ name: 'protection' })
export function getStaticPaths() {
  return profiles()
}
export function GET({ params: { id } }: { params: { id: string } }) {
  return Response.json(protectionProfile({ data, id }))
}
