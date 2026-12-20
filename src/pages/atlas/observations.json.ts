import observations from '../../data/atlas/observations.json'
import { firstYear, lastYear, metrics, whr, imf } from '../../data/atlas/metrics.ts'
export function GET() {
  return Response.json({ firstYear, lastYear, metrics, lifeEvaluation: whr, goodsTrade: imf, ...observations })
}
