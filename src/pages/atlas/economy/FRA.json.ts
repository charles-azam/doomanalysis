import { frenchEconomy } from '../../../data/atlas/france-economy.ts'
export function GET() {
  return Response.json(frenchEconomy())
}
