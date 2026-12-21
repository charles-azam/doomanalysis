import { book } from '../../../data/atlas/society/books.ts'
import { protectionIndex, type ProtectionBook } from '../../../model/society/protection.ts'

export function GET() {
  return Response.json(protectionIndex(book<ProtectionBook>({ name: 'protection' })))
}
