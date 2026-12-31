import { writeFileSync } from 'node:fs'
import { responses } from '../../src/model/century/engine.ts'
import { nowOf } from '../../src/model/century/now.ts'
import { endOf, endsOf, type End, type EndsFile } from '../../src/model/century/ends.ts'
import type { Arm, Counter } from './counter.ts'

/**
 * How the average person lives in 2100 in each future, under each of the three assumptions, and with the year of AI drawn instead of assumed. Writes src/data/century/ends.json for the front page.
 * pass.ts runs it. The futures are those of levels.json and futures.json.
 */
export const ends: Counter<Partial<Record<Arm, End[]>>> = {
  needs: (futures) => ({ mild: futures, severe: futures, extreme: futures, later: futures }),
  open: () => { const part: Partial<Record<Arm, End[]>> = {}; return { start: ({ arm }) => { const own = (part[arm] ??= []); return ({ run }) => void own.push(endOf({ run: run })) }, part: () => part } },
  write: ({ parts, futures, folder, setup }) => {
    const rowOf = (arm: Arm): EndsFile['later'] => endsOf({ ends: parts.flatMap((part) => part[arm] ?? []) }), now = nowOf({ setup: setup }).world({ read: ({ living }) => living })
    const file: EndsFile = { futures: futures, now: Number(now.toPrecision(4)), rows: Object.fromEntries(responses.map((response) => [response, rowOf(response)])) as EndsFile['rows'], later: rowOf('later') }
    writeFileSync(`${folder}/ends.json`, `${JSON.stringify(file)}\n`)
    return ['ends.json']
  },
}
