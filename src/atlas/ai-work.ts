import { load } from './data.ts'

type Publication = { title: string; source: string; url: string; published: string; sha256: string }
type Exposure = { women: number; men: number; year: number }
type AIWork = {
  license: string
  retrieved: string
  brief: Publication
  countries: Record<string, Exposure>
  world: Publication & Exposure
}

/** ILO estimates, % of each sex's employment in GenAI exposure gradients 1–4.
 * The world year identifies the model release. Country years describe the employment mix.
 * Exposure measures potential task changes. It does not predict job losses. */
export const aiWork = load<AIWork>('ai-work')

/** Only places actually in the ILO figure. Never default missing places to world shares. */
export function aiWorkFor({ iso }: { iso: string }): (Exposure & Publication) | null {
  return Object.hasOwn(aiWork.countries, iso) ? { ...aiWork.brief, ...aiWork.countries[iso] } : null
}
