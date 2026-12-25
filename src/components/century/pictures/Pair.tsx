import '../../../styles/century-pair.css'
import { grades } from '../../../model/century/grades.ts'
import type { Spot } from '../facing.ts'
import { people, type YearTwice } from '../hinges-case.ts'
import { TwinGlobes } from '../TwinGlobes.tsx'

/** The world of one year twice, with an event and without it, each globe under its name and the people alive. The same picture as on /century/hinges/, with nothing to press. */
export function Pair({ spots, twice, names = ['With it', 'Without it'], legend = true }: { spots: Spot[]; twice: YearTwice; names?: [string, string]; /** The five colours, for a page that does not show them elsewhere. */ legend?: boolean }) {
  const { here, there, alive, ended, missing, turn } = twice, seen = new Set([...(ended.here ? '' : here), ...(ended.there ? '' : there)])
  const digits = Math.abs(alive.there - alive.here) < 1000 ? 2 : 1
  return (
    <figure className="pair">
      <p className="names figures">{([['with', names[0], alive.here], ['without', names[1], alive.there]] as const).map(([side, name, millions]) => <span key={side} className={side}>{name} <b>{people({ millions: millions, digits: digits }).join(' ')}</b></span>)}</p>
      <div className="globes"><TwinGlobes spots={spots} here={here} there={there} ended={ended} turn={turn} place={undefined} one={false} outline="none" missing={missing} /></div>
      {legend ? <ul className="small" aria-label="How people live in a country">{grades.map((grade, k) => (seen.has(String(k)) ? <li key={grade.name}><i style={{ background: grade.color }} />{grade.name}</li> : null))}</ul> : null}
    </figure>
  )
}
