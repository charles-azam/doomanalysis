import { useState, type ReactNode } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import type { DeathKey, Dossier } from '../../model/relations/conflict.ts'
import {
  dimensions,
  documentCount,
  documentScale,
  examples,
  facets,
  peaceQuery,
  peaceSource,
  peaceYears,
  type PeaceData,
  type PeaceKey,
} from '../../model/relations/peacemaking.ts'
import { published } from '../../model/atlas-sections.ts'
import { Loading, RankedMap, YearChart } from './Common.tsx'
import { Agreements } from './Records.tsx'
import { count, decimal, param, update, useFile } from './hooks.ts'
import './peacemaking.css'

type Selection = { book: PeaceData; id: string; measure: PeaceKey; year: number; share: boolean }
type Data = NonNullable<ReturnType<typeof documentCount>>
const pct = (v: number) => decimal(v) + '%'
const period = (year: number) => year || '1990–2025'
const ratioLabel = (row: Data) =>
  count(row.value) + ' of ' + count(row.total) + (row.total === 1 ? ' document' : ' documents')
function Tabulation({ view, subjects, pick }: { view: Selection; subjects: boolean; pick: (k: PeaceKey) => void }) {
  const rank = useRanking(subjects ? 'country' : 'none')
  const { book, id, measure, year } = view
  function cell(row: Data | undefined, k: PeaceKey, place: string) {
    if (!row) return <td className="rl-num">—</td>
    return (
      <td className="rl-num">
        <a href={peaceQuery({ book, id: place, key: k, year })} title={ratioLabel(row)}>
          <b>{count(row.value)}</b>
          <small>{pct(row.share)}</small>
          <span className="pax-line">
            <i style={{ width: row.share + '%' }} />
          </span>
        </a>
      </td>
    )
  }
  return (
    <div>
      <h3>{subjects ? 'Subjects in the text' : 'Status, scope and stage'}</h3>
      <p className="sub">
        {subjects
          ? 'Topics can overlap. A reference can be a single mention.'
          : 'Each document has one entry in each group.'}
      </p>
      <table className="rl-table">
        <thead>
          <tr>
            <th>{rank.heading('name', subjects ? 'Subject' : 'Category', true)}</th>
            <th className="rl-num">{rank.heading('country', id)}</th>
            <th className="rl-num">{rank.heading('world', 'World')}</th>
          </tr>
        </thead>
        {dimensions
          .filter(([name]) => (name === 'Subjects') === subjects)
          .map(([name, group]) => {
            const values = group.map((key) => ({
              key,
              country: documentCount({ book, id, year, key }),
              world: documentCount({ book, id: 'WLD', year, key }),
            }))
            const rows = rank.sort(values, {
              name: (r) => facets[r.key][0],
              country: (r) => r.country?.value,
              world: (r) => r.world?.value,
            })
            return (
              <tbody key={name}>
                {!subjects && (
                  <tr className="pax-group">
                    <th scope="rowgroup" colSpan={3}>
                      {name}
                    </th>
                  </tr>
                )}
                {rows.map((r) => (
                  <tr key={r.key} className={r.key === measure ? 'selected' : ''}>
                    <th scope="row">
                      <button
                        type="button"
                        className="rl-link"
                        title={facets[r.key][3]}
                        aria-pressed={r.key === measure}
                        onClick={() => pick(r.key)}
                      >
                        {facets[r.key][0]}
                      </button>
                    </th>
                    {cell(r.country, r.key, id)}
                    {cell(r.world, r.key, 'WLD')}
                  </tr>
                ))}
              </tbody>
            )
          })}
      </table>
    </div>
  )
}

function ByYear({ view, name, select }: { view: Selection; name: string; select: (y: number) => void }) {
  const { book, id, measure: key, year, share } = view
  const chart = (place: string, label: string) => {
    const value = (row?: Data) => (share ? row?.share : row?.value)
    const points = peaceYears.map((y) => {
      const row = documentCount({ book, id: place, key, year: y })
      return { year: y, value: value(row), note: row ? ratioLabel(row) : undefined }
    })
    return (
      <YearChart
        name={label}
        points={points}
        pick={select}
        year={year}
        href={peaceQuery({ book, id: place, key, year })}
        format={share ? pct : count}
        muted={place === 'WLD'}
        peak={share ? 100 : undefined}
        aggregate={{ label: 'All years', value: value(documentCount({ book, id: place, key, year: 0 })) }}
      />
    )
  }
  return (
    <div className="rl-pair">
      {chart(id, name)}
      {chart('WLD', 'World')}
    </div>
  )
}
function Notes({ book }: { book: PeaceData }) {
  const { credit } = book
  return (
    <details className="rl-disclosure">
      <summary>Definitions, sources and reuse</summary>
      <dl>
        <dt>Location</dt>
        <dd>
          <a href={peaceSource.book}>PA-X v10 · Con</a> tags the origin or territory of a conflict. For a purely
          interstate agreement it lists states that signed or assented. Tags can predate statehood. Palestine and East
          Timor have their own entries. Former Yugoslavia has no successor assigned here.
        </dd>
        <dt>Coverage</dt>
        <dd>
          <a href={credit.download}>2,257 documents</a> appear once in the world count. The 106 mapped places have 2,717
          country tags. Three documents refer only to Somaliland, Bougainville and the UN, or Kurdistan. A blank means
          no entry for that place and period. Zero means the place has documents but none match the chosen category.
        </dd>
        <dt>Subjects</dt>
        <dd>
          Any positive code counts once, regardless of detail or later enforcement. Ceasefire provisions can appear in
          broader texts. The ceasefire stage counts only documents devoted to those arrangements. A document’s inclusion
          does not establish a lasting peace.
        </dd>
        <dt>Scope</dt>
        <dd>
          <a href={peaceSource.about}>PA-X</a> includes local agreements, interim arrangements and some unilateral
          documents. UCDP’s narrower set appears separately. The two series overlap. Adding their counts would
          double-count some documents.
        </dd>
        <dt>Credit</dt>
        <dd>
          <a href={credit.study}>Bell and Badanjak (2019)</a> ·{' '}
          <a href={peaceSource.book}>Bell et al. (2026), PA-X Codebook v10</a> · <a href={peaceSource.home}>PA-X</a>,
          conceived by Professor Christine Bell. The University of Edinburgh holds copyright and database rights.{' '}
          <a href="/atlas/relations/peacemaking.json">Atlas aggregates</a> adapted under{' '}
          <a href={credit.license}>CC BY-NC-SA 4.0</a> · <a href={peaceSource.terms}>Terms</a>.
        </dd>
      </dl>
    </details>
  )
}
type Props = DeskProps & {
  year: number
  measure: PeaceKey
  controls: ReactNode
  selectYear: (year: number) => void
  setMeasure: (key: DeathKey | PeaceKey) => void
  dossier: ReturnType<typeof useFile<Dossier>>
}

export function Peacemaking({
  id,
  countries,
  choose,
  measure,
  controls,
  year,
  selectYear,
  setMeasure,
  dossier,
}: Props) {
  const request = useFile<PeaceData>('/atlas/relations/peacemaking.json')
  const [relative, changeUnit] = useState(() => param('unit') === 'share')
  const share = measure !== 'peace' && relative
  const head = (
    <div className="rl-heading" id="peacemaking">
      <h2>Peace agreements</h2>
      <div className="rl-options pax-controls">
        {controls}
        {measure !== 'peace' && (
          <select
            aria-label="Peace document unit"
            value={share ? 'share' : 'count'}
            onChange={(e) => {
              const enabled = e.target.value === 'share'
              changeUnit(enabled)
              update({ unit: enabled ? 'share' : null })
            }}
          >
            <option value="count">Documents</option>
            <option value="share">% of documents</option>
          </select>
        )}
        <select aria-label="Peace agreement year" value={year} onChange={(e) => selectYear(Number(e.target.value))}>
          <option value={0}>1990–2025</option>
          {peaceYears.toReversed().map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
  const book = request.data
  if (!book)
    return (
      <div className="relations pax">
        {head}
        <Loading what="PA-X aggregates" request={request} />
      </div>
    )
  const name = countries.find((c) => c.id === id)?.name ?? id
  const view = { book, id, measure, year, share }
  const [title, , , definition] = facets[measure]
  const scale = documentScale({ book, key: measure, annual: Boolean(year), share })
  const bases: Record<string, number> = {}
  const marks = countries.map((c) => {
    const row = documentCount({ book, id: c.id, year, key: measure })
    if (row) bases[c.id] = row.total
    return {
      ...c,
      value: share ? row?.share : row?.value,
      label: row ? (share ? pct(row.share) : count(row.value)) : '—',
      detail: row ? ratioLabel(row) + ' · ' + period(year) : 'No PA-X entry in this period',
    }
  })
  const chosen = documentCount({ book, id, year, key: measure })
  const worldwide = documentCount({ book, id: 'WLD', year, key: measure })!
  const source = (key: PeaceKey, code = id) => peaceQuery({ book, id: code, year, key })
  const texts = examples.filter((t) => t.places.includes(id) && (!year || t.year === year))
  const profile = (code: string, label: string, row: Data) => (
    <span>
      {label}{' '}
      <a href={source(measure, code)}>
        <b>{count(row.value)}</b>
      </a>
      {measure !== 'peace' && (
        <>
          {' '}
          / <a href={source('peace', code)}>{count(row.total)}</a> ({pct(row.share)})
        </>
      )}
    </span>
  )
  const pick = (key: PeaceKey) => {
    setMeasure(key)
    document.getElementById('peacemaking')?.scrollIntoView({ block: 'start' })
  }
  return (
    <div className="relations pax">
      {head}
      <p className="sub">
        {definition} · <a href={peaceSource.field}>PA-X v10</a> ·{' '}
        <button className="rl-link" type="button" onClick={() => setMeasure('deaths')}>
          Organized violence →
        </button>
      </p>
      <RankedMap
        id={id}
        choose={choose}
        title={title + ' · ' + period(year)}
        scale={scale}
        marks={marks}
        valueTitle={share ? 'Share' : 'Count'}
        secondary={measure !== 'peace' ? { name: 'All', values: bases } : undefined}
        caption={
          <>
            <div className="rl-selected pax-caption">
              {chosen ? profile(id, name, chosen) : <span>{name} · No entry</span>}
              {profile('WLD', 'World', worldwide)}
            </div>
            <p className="rl-smallsub">A document can carry several country tags. The world total counts it once.</p>
          </>
        }
      />
      <div className="rl-heading">
        <h3>
          {title} · {period(year)}
        </h3>
        {year ? (
          <button type="button" className="rl-link" onClick={() => selectYear(0)}>
            All years
          </button>
        ) : null}
      </div>
      <p className="sub">
        {share ? 'Share of documents in each year' : 'Document counts · Separate scales'} · Hatching marks years without
        entries
      </p>
      <ByYear view={view} name={name} select={selectYear} />
      {chosen && (
        <div className="pax-open">
          <a href={source(measure)}>Open {name} records ↗</a>
          {texts.length > 0 && (
            <div>
              <span>Selected texts for {name}</span>{' '}
              {texts.map((t) => (
                <a key={t.number} href={peaceSource.home + 'agreements/' + t.number + '/'}>
                  {t.name} · {t.year}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="chapter">
        <h2>What the documents cover</h2>
        <span>
          {name} · {period(year)}
        </span>
      </div>
      <p className="sub">
        All documents for each place · Counts and shares · <a href={peaceSource.book}>PA-X coding guide</a>
      </p>
      <div className="rl-pair pax-pair">
        <Tabulation view={view} subjects={false} pick={pick} />
        <Tabulation view={view} subjects pick={pick} />
      </div>
      <Notes book={book} />
      <div className="pax-ucdp">
        {year > 2021 ? (
          <p className="sub">The separate UCDP agreement series ends in 2021.</p>
        ) : dossier.data ? (
          <Agreements
            heading={'UCDP · Signed agreements · ' + name}
            rows={dossier.data.treaties.filter((r) => !year || r.date.startsWith(String(year)))}
          />
        ) : (
          <Loading what="UCDP agreements" request={dossier} />
        )}
      </div>
      <div className="foot">
        <button
          type="button"
          className="rl-link"
          onClick={() => {
            setMeasure('deaths')
            document.getElementById('peacemaking')?.scrollIntoView({ block: 'start' })
          }}
        >
          UCDP · Organized violence →
        </button>
        {published.includes('relations') && (
          <a href={'/societies/relations/?country=' + id + (year ? '&year=' + year : '') + '#peacekeeping'}>
            UN peacekeeping →
          </a>
        )}
        {published.includes('lebanon') && <a href="/societies/lebanon/?period=taif">Lebanon · Taif talks →</a>}
      </div>
    </div>
  )
}
