import { Fragment } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { mass, total } from '../../model/resources/format.ts'
import { mineralLabel, mineralShare, type Mineral } from '../../model/resources/minerals.ts'
import {
  copperRefinery,
  processing,
  refiningSource,
  stageLink,
  type ProcessKey,
  type ProcessRow,
} from '../../model/resources/refining.ts'
import './refining.css'

const paper = (page: number) => refiningSource.report + '#page=' + page
const constraints: Record<ProcessKey, [number, string]> = {
  copper: [
    54,
    'Acid leaching supplies over 15% of primary copper. Chile and DR Congo run the largest operations that depend on sulphuric acid.',
  ],
  nickel: [
    54,
    'Indonesian plants use sulphuric acid to leach nickel under pressure. The Middle East supplied 75% of Indonesia’s sulphur imports.',
  ],
  cobalt: [
    54,
    'Most cobalt comes from copper mines in DR Congo or nickel processing in Indonesia. Operations at both can depend on sulphuric acid.',
  ],
  lithium: [
    54,
    'Acid accounts for over 11% of hard-rock lithium chemical production costs in the IEA’s May 2026 estimate, up from 3% in January.',
  ],
  manganese: [
    188,
    'In 2026 the IEA identified only two operating plants making battery-grade manganese sulphate outside China, in Japan and Belgium.',
  ],
  graphite: [
    294,
    'Removing silica with hydrofluoric acid requires corrosion-resistant equipment and waste treatment. Graphitisation can require heat near 3,000 °C.',
  ],
  'rare-earths': [
    287,
    'Rare earths have similar chemical properties. Separating them with solvents requires data on how each element partitions between liquids.',
  ],
}
const aliases: Record<string, string> = {
  COD: 'DR Congo',
  USA: 'United States',
  Others: 'Rest of world',
  Europe: 'Europe',
}
const marketValue = (v: number) => '$' + total(v) + 'bn'
type Place = (id: string) => string
function Producer({ row, place, mine = false }: { row: ProcessRow; place: Place; mine?: boolean }) {
  const item = mine ? row.mine : row.refiner
  const label = mine ? mineralShare(item.share) : item.share + '%'
  const title = mine
    ? total(row.mine.tonnes) + ' ÷ ' + total(row.mine.world) + ' t · USGS estimate'
    : row.product + ' · IEA 2025'
  return (
    <div className="refining-lead">
      <span>{place(item.id)}</span>
      <a href={mine ? row.source : refiningSource.shares} title={title}>
        {label}
      </a>
      <i aria-hidden>
        <i style={{ width: item.share + '%' }} />
      </i>
    </div>
  )
}

function Details({ row, place }: { row: ProcessRow; place: Place }) {
  const [page, note] = constraints[row.key]
  const link = ({ id, view }: { id: string; view: 'mine' | 'trade' }) => stageLink({ id, key: row.key, view })
  return (
    <tr className="refining-detail">
      <td colSpan={6}>
        <div className="refining-read">
          <div>
            <div className="res-line">
              <b>{row.product} · 2025</b>
              <a href={refiningSource.shares}>IEA ↗</a>
            </div>
            <div className="refining-shares">
              {row.shares.map((item) => (
                <span key={item.id}>
                  {place(item.id)} <a href={refiningSource.shares}>{item.share}%</a>
                </span>
              ))}
            </div>
            <p className="res-foot">
              {row.coverage !== 100 && <>Published shares sum to {row.coverage}%. </>}
              Leading share <a href={refiningSource.shares}>{row.prior}% in 2023</a>
              {row.market != null && (
                <>
                  {' '}
                  · <a href={refiningSource.market}>{marketValue(row.market)} market in 2025</a>
                </>
              )}
              .
            </p>
            <a className="refining-link" href={link({ id: row.refiner.id, view: 'trade' })}>
              {place(row.refiner.id)} · {row.name.toLowerCase()} trade, 2024 →
            </a>
          </div>
          <div>
            <div className="res-line">
              <b>{row.ore}</b>
              <a href={row.source} title={total(row.mine.tonnes) + ' t / ' + total(row.mine.world) + ' t'}>
                {place(row.mine.id)} {mass(row.mine.tonnes)} / {mass(row.mine.world)}
              </a>
            </div>
            <p className="res-foot">
              {note} <a href={paper(page)}>IEA p. {page}</a>
            </p>
            <a className="refining-link" href={link({ id: row.mine.id, view: 'mine' })}>
              {place(row.mine.id)} · mine output, 2025 ↑
            </a>
          </div>
        </div>
      </td>
    </tr>
  )
}

export function Refining({
  mineral,
  countries,
  pick,
}: {
  mineral: Mineral
  countries: DeskProps['countries']
  pick: (key: ProcessKey) => void
}) {
  const ranking = useRanking('refining')
  const rows = ranking.sort(processing, {
    name: (r) => r.name,
    mine: (r) => r.mine.share,
    refining: (r) => r.refiner.share,
    prior: (r) => r.prior,
    change: (r) => r.change,
    market: (r) => r.market,
  })
  const place = (id: string) => aliases[id] ?? countries.find((c) => c.id === id)?.name ?? id
  return (
    <section id="refining" className="res-chapter refining">
      <h2>Mining and refining</h2>
      <p className="sub">
        Largest producer’s share at each stage in 2025 · Change in the leading refining share since 2023, in percentage
        points
      </p>
      <table className="res-table refining-matrix">
        <thead>
          <tr>
            <th>{ranking.heading('name', 'Mineral', true)}</th>
            <th>{ranking.heading('mine', 'Mining')}</th>
            <th>{ranking.heading('refining', 'Refining')}</th>
            <th className="refining-extra">{ranking.heading('prior', 'Refining ’23')}</th>
            <th>{ranking.heading('change', 'Δ pp')}</th>
            <th className="refining-extra">{ranking.heading('market', 'Market')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const active = row.key === mineral
            return (
              <Fragment key={row.key}>
                <tr className={active ? 'refining-active' : ''}>
                  <th scope="row">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={(event) => {
                        if (active) return
                        const button = event.currentTarget
                        const top = button.getBoundingClientRect().top
                        pick(row.key)
                        // Switching minerals also changes the rows above this chart.
                        requestAnimationFrame(() => {
                          if (button.isConnected) window.scrollBy(0, button.getBoundingClientRect().top - top)
                        })
                      }}
                    >
                      {row.name}
                    </button>
                  </th>
                  <td>
                    <Producer row={row} place={place} mine />
                  </td>
                  <td>
                    <Producer row={row} place={place} />
                  </td>
                  <td className="refining-extra">
                    <a href={refiningSource.shares}>{row.prior}%</a>
                  </td>
                  <td>
                    <a href={refiningSource.shares} title={row.refiner.share + '% − ' + row.prior + '%'}>
                      {row.change < 0 ? '−' : '+'}
                      {Math.abs(row.change)}
                    </a>
                  </td>
                  <td className="refining-extra">
                    {row.market != null ? <a href={refiningSource.market}>{marketValue(row.market)}</a> : '—'}
                  </td>
                </tr>
                {active && <Details row={row} place={place} />}
              </Fragment>
            )
          })}
        </tbody>
      </table>
      <p className="res-foot">
        Select a mineral for the producer split. Refining covers <a href={paper(30)}>manganese sulphate</a>,{' '}
        <a href={paper(118)}>battery-grade graphite and magnet rare earths</a>. Mine output covers a wider range of
        manganese and rare earths, and only natural graphite.
      </p>
      <details>
        <summary>Source differences and product scope</summary>
        <p>
          The <a href={paper(118)}>graphite refining series</a> includes synthetic and spherical graphite. Mine shares
          use 2025 country tonnages divided by the USGS world estimate. Its lithium total excludes the United States.
          The IEA uses different mine estimates and covers only magnet elements in its rare-earth mining series.{' '}
          <a href={paper(32)}>IEA mine comparison</a>
        </p>
        <p>
          Refining shares follow the <a href={refiningSource.shares}>IEA online chart</a>. A country without a separate
          share may be grouped with others. The published figures sum to 97–101% and retain their original values. The
          change compares the largest share in each year.
        </p>
        <p>
          For copper, the IEA’s <a href={refiningSource.market}>market chart</a> also reports China at 47%. The{' '}
          <a href={paper(31)}>printed bar</a> reads about 50%. The <a href={refiningSource.copper}>USGS estimate</a> is{' '}
          {mineralLabel(copperRefinery.value)} of {mineralLabel(copperRefinery.world)}, or{' '}
          {mineralShare(copperRefinery.share)}.
        </p>
        <p>
          Market size is the IEA’s global 2025 estimate in US dollars. Only five products appear in both datasets. A
          market’s value does not measure refining margins. Customs headings cover different products and years.
        </p>
        <p>
          Shares and market sizes adapted from IEA (2026),{' '}
          <a href={refiningSource.report}>Global Critical Minerals Outlook</a>, Paris ·{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Rankings and changes by Doom Analysis.
        </p>
      </details>
    </section>
  )
}
