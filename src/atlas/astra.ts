import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import packet from '../../research/astra/question.json' with { type: 'json' }
import a from '../../research/astra/A.json' with { type: 'json' }
import b from '../../research/astra/B.json' with { type: 'json' }
import c from '../../research/astra/C.json' with { type: 'json' }
const input = readFileSync('research/astra/question.json')
export const digest = '6915bc302d0345d678bad1ce4e1a803f13c76e32b44e75fad8c52e950eb126bf'
if (createHash('sha256').update(input).digest('hex') !== digest) throw Error('The issued Astra question changed')
export const forecaster = 'gpt-6.3-astra'
export const runs = [a, b, c].map((answer, index) => ({ id: ['A', 'B', 'C'][index], ...answer }))
export function replicate({ answers }: { answers: { date: string; probability: number }[] }) {
  if (
    answers.length !== 3 ||
    answers.some((r) => r.date !== packet.asOf || !Number.isFinite(r.probability) || r.probability < 0 || r.probability > 1)
  )
    throw Error('Three valid, same-date judgments required')
  return answers.map((r) => r.probability).sort((a, b) => a - b)[1]
}
export const median = replicate({ answers: runs })
export const release = {
  packet,
  digest,
  forecaster,
  reasoningEffort: 'high',
  runs,
  median,
  protocol: readFileSync('research/astra/replication.md', 'utf8'),
}
