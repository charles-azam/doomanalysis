import type { ReactNode } from 'react'
import { scoreIn } from './BookGlobe.tsx'
import { Stripes } from './pictures/Stripes.tsx'
import { crowd } from './tolls.ts'
import { gradeOf, grades } from '../../model/century/grades.ts'
import type { Century } from '../../model/century/setup.ts'

/** What happens to a country in this future: told in the book, or only held by the record. */
export type Mention = { key: string; n: number; year: number; label: string; /** The passage that tells it. */ id: string | null }

/** One country in the year on the globe, beside the globe: how it stands, and what happens to it. The name is also the way to any other country, for a small globe or no pointer. */
export function Place({ run, iso3, bytes, year, countries, mentions, lifeLink, open, note, onMention, onPick, onClose }: {
  /** The century behind the book; null while it is being run in the reader's browser. */
  run: Century | null
  iso3: string; year: number; countries: [string, string][]; mentions: Mention[] | null; lifeLink: string
  /** The bytes the globe is coloured by, one a year, so that the two always agree. */
  bytes: number[]
  /** The line that is open, and what stands behind it. */ open: number | null; note: ReactNode
  onMention: (mention: Mention) => void; onPick: (iso3: string) => void; onClose: () => void
}) {
  const at = run === null ? 0 : (year - run.from) * run.ids.length + run.ids.indexOf(iso3)
  const byte = bytes[year - 2025]
  const grade = byte === 127 ? null : grades[gradeOf({ share: scoreIn(byte) / 100 })], killed = run === null ? 0 : run.series.killed[at]
  return (
    <section className="place" aria-label="A country in this future">
      <div className="facts">
        <button type="button" className="close" aria-label="Close" onClick={onClose}>×</button>
        <p className="name you-place" title="Choose another country"><span>{countries.find(([id]) => id === iso3)?.[1].replace(/^the /, '')}</span>
          <select aria-label="Choose another country" value={iso3} onChange={(event) => onPick(event.target.value)}>{countries.map(([id, name]) => <option key={id} value={id}>{name.replace(/^the /, '')}</option>)}</select>
        </p>
        {grade === null ? <p>No record in {year}</p> : <>
          <p className="grade"><i style={{ background: grade.color }} />{byte >= 128 ? `At war, ${grade.name.toLowerCase()}` : grade.name} <b>{scoreIn(byte)}</b> of 100</p>
          <p>{run === null ? '…' : `${crowd({ count: run.series.pop[at] })} people`}{killed >= 1000 && <>, <b>{crowd({ count: killed })} killed</b></>}</p>
          <p>{run === null ? '…' : `output of $${Math.round(run.series.gdp[at] / 365).toLocaleString('en-US')} a day each`}</p>
        </>}
        <a className="act" href={lifeLink}>A life there</a>
      </div>
      <Stripes scores={bytes.map((entry) => (entry === 127 ? null : scoreIn(entry)))} year={year} label="The life score of this country, a stripe a year from 2025 to 2100" />
      {mentions && mentions.length > 0
        ? <ul aria-label="What happens there">{mentions.map((mention) => <li key={mention.key}><button type="button" aria-expanded={open === mention.n} onClick={() => onMention(mention)}><span className="when">{mention.year}</span><span>{mention.label}</span></button></li>)}</ul>
        : <ul><li className="grey">{mentions === null ? '…' : 'Nothing out of the ordinary.'}</li></ul>}
      {note}
    </section>
  )
}
