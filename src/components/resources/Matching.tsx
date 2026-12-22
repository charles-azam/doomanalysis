import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import {
  type Sheet,
  type Zone,
  type Palette,
  type Query,
  type Policy,
  markets,
  palettes,
  policies,
  menus,
  readMatching,
  procurement,
  rule,
} from '../../model/resources/matching.ts'
import { amount, total, share as saveSection } from '../../model/resources/format.ts'
import release from '../../data/atlas/resources/matching.json'
import './matching.css'

const sheets: Sheet[] = release.tables
const data = 'https://zenodo.org/records/12819516'
const journal = 'https://doi.org/10.1016/j.esr.2024.101488'
const paper = release.sources['firm-247-journal.pdf']
const edf =
  'https://www.edf.fr/sites/groupe/files/2025-10/EDF%20RD%20White%20Paper%20%28external%29%20CFE%2024-7%20%28vf%29.pdf%20derni%C3%A8re%20version.pdf#page=5'
const archive = release.sources['firm-247.zip']
const code = 'https://github.com/Irieo/247-procurement-paper/tree/9bec5ed9b7a3c04952393fb84634803f80c5e965'
const euros = (v: number) => v.toFixed(2)
const percent = (v: number) => (v * 100).toFixed(1) + '%'
const short = (v?: number) => (v == null ? '—' : v === 0 ? '0' : v < 0.01 ? '<0.01' : amount(v))
type Pick = { matching: Policy; palette: Palette }
type Panel = { sheet: Sheet; active: Pick }

function PriceRows({ sheet, active, onPick }: { sheet: Sheet; active: Pick; onPick: (next: Pick) => void }) {
  const top = Math.max(...palettes.flatMap((p) => sheet.cases[p].map((c) => c.gross)))
  const rank = useRanking('unused')
  const sorted = rank.sort(
    policies.map((policy, index) => ({ policy, index })),
    {
      policy: (r) => r.index,
      p1: (r) => sheet.cases.p1[r.index].gross,
      p2: (r) => sheet.cases.p2[r.index].gross,
      p3: (r) => sheet.cases.p3[r.index].gross,
    },
  )
  return (
    <div>
      <div className="res-line">
        <b>Gross cost · €/MWh</b>
        <a href={data}>Riepin &amp; Brown · 2024</a>
      </div>
      <table className="res-table matching-cost">
        <thead>
          <tr>
            <th>{rank.heading('policy', 'Target', true)}</th>
            <th>{rank.heading('p1', 'Base', true)}</th>
            <th>{rank.heading('p2', '+ H₂', true)}</th>
            <th>{rank.heading('p3', '+ Firm', true)}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map(({ policy, index }) => (
            <tr key={policy} className={index === 2 ? 'matching-break' : ''}>
              <th scope="row">{rule(policy)}</th>
              {palettes.map((palette) => {
                const cost = sheet.cases[palette][index].gross
                const label = rule(policy) + ' · ' + menus[palette] + ' · €' + euros(cost) + ' per MWh'
                return (
                  <td key={palette}>
                    <button
                      type="button"
                      aria-label={label}
                      aria-pressed={palette === active.palette && policy === active.matching}
                      title={label}
                      onClick={() => onPick({ matching: policy, palette })}
                    >
                      <i style={{ width: (100 * cost) / top + '%' }} aria-hidden />
                      <span>{euros(cost)}</span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="res-foot">
        Base · Wind, solar and batteries. The next columns add hydrogen storage, then dispatchable plants. Each column
        keeps the earlier options.
      </p>
    </div>
  )
}

function Account({ active, sheet }: Panel) {
  const { matching, palette } = active
  const { row, selected, net, achieved, relative, installed } = procurement({ sheet, ...active })
  const rank = useRanking('unused')
  const pieces = rank.sort(selected, { name: (r) => r.name, mw: (r) => r.mw, euro: (r) => r.euro })
  const sign = relative > 0 ? '+' : ''
  return (
    <div className="matching-detail">
      <div className="res-line">
        <b>
          {rule(matching)} · {matching === 'ref' ? 'No new contracts' : menus[palette]}
        </b>
        <span>€{euros(row.gross)}/MWh</span>
      </div>
      <div className="matching-cover">
        <span>
          Clean share <b>{percent(achieved)}</b>
        </span>
        <span>{matching === 'res100' ? 'Annual benchmark' : sign + relative.toFixed(1) + '% vs annual'}</span>
      </div>
      <div
        className="matching-bar"
        role="img"
        aria-label={percent(row.local) + ' from contracted supply, ' + percent(row.grid) + ' credited from grid'}
      >
        <i style={{ width: 100 * row.local + '%' }} />
        <i style={{ width: 100 * row.grid + '%' }} />
      </div>
      <div className="matching-label">
        <span>Portfolio {percent(row.local)}</span>
        <span>Grid credit {percent(row.grid)}</span>
        <span>Other {percent(1 - achieved)}</span>
      </div>
      <table className="res-table matching-items">
        <thead>
          <tr>
            <th>{rank.heading('name', 'Portfolio', true)}</th>
            <th>{rank.heading('mw', 'MW')}</th>
            <th>{rank.heading('euro', '€/MWh')}</th>
          </tr>
        </thead>
        <tbody>
          {pieces.map((r) => (
            <tr key={r.index}>
              <th scope="row">{r.name}</th>
              <td>
                <a href={data}>{short(r.mw)}</a>
              </td>
              <td>
                <a href={data}>{euros(r.euro)}</a>
              </td>
            </tr>
          ))}
          <tr>
            <th scope="row">Surplus sales</th>
            <td></td>
            <td>
              <a href={data}>
                {row.revenue >= 0.005 ? '−' : ''}
                {euros(row.revenue)}
              </a>
            </td>
          </tr>
          <tr className="total">
            <th scope="row">After sales</th>
            <td></td>
            <td>
              <a href={data}>{euros(net)}</a>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="res-foot">
        {amount(installed)} MW of wind and PV for a steady <b>{total(sheet.mw)} MW</b> load. Storage MW measure
        discharge power.
      </p>
    </div>
  )
}

export function Matching() {
  const [view, set] = useState(() =>
    readMatching(new URLSearchParams(typeof location === 'undefined' ? '' : location.search)),
  )
  const { zone, buyers, plan, matching, palette } = view
  const sheet = sheets.find((s) => s.zone === zone && s.buyers === buyers && s.year === plan)!
  function update(next: Partial<Query>) {
    const value = { ...view, ...next }
    set(value)
    saveSection({ section: 'matching', values: value })
  }
  const active = { matching, palette }
  const selected = procurement({ sheet, ...active })
  return (
    <section className="res-chapter matching" id="matching">
      <div className="res-head">
        <h2>Clean power at the time of use</h2>
        <div>
          <select
            value={zone}
            aria-label="Electricity market"
            onChange={(e) => update({ zone: e.currentTarget.value as Zone })}
          >
            {Object.entries(markets).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={plan}
            aria-label="Procurement model year"
            onChange={(e) => update({ plan: Number(e.currentTarget.value) })}
          >
            {[2025, 2030].map((y) => (
              <option key={y} value={y}>
                {y} model
              </option>
            ))}
          </select>
          <select
            value={buyers}
            aria-label="Share of commercial and industrial load participating"
            onChange={(e) => update({ buyers: Number(e.currentTarget.value) })}
          >
            {[10, 25].map((x) => (
              <option key={x} value={x}>
                {x}% of C&amp;I load
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="sub">
        <a href={paper + '#page=3'}>Three-hour model</a> · {amount(selected.twh)} TWh/yr of commercial and industrial
        demand · Annual renewable purchasing covers <b>{percent(selected.annual.local + selected.annual.grid)}</b> at
        the time of use, including clean grid imports.
      </p>
      <div className="res-split">
        <PriceRows sheet={sheet} active={active} onPick={update} />
        <Account active={active} sheet={sheet} />
      </div>
      <details>
        <summary>Matching rules, technology assumptions and costs</summary>
        <p>
          <a href={journal}>Riepin &amp; Brown (2024)</a> model a steady load for {buyers}% of a zone’s commercial and
          industrial demand. Each year is a separate scenario. The buyers stay connected to the grid.
        </p>
        <p>
          Annual purchasing contracts enough renewable production over a year. For the percentage targets, only supply
          matched to demand in each of <a href={paper + '#page=3'}>2,920 three-hour periods</a> counts, plus the clean
          share of imports in that period. The target covers a share of annual use. Surplus sales count toward revenue
          only and are capped at 20% of annual demand. These results cannot establish hourly reliability or backup
          during an outage.
        </p>
        <p>
          The <a href={paper + '#page=3'}>hydrogen case</a> allows electrolysers, salt caverns and fuel cells. The third
          option also permits a gas-fired Allam cycle with carbon capture and an illustrative capital-intensive firm
          generator such as advanced geothermal or nuclear. Both firm technologies use assumed costs.
        </p>
        <p>
          Each component divides annual spending by <b>{total(sheet.mw)} MW × 8,760 h</b>. Storage includes conversion
          and the energy store. The table uses <a href={data}>published model results</a>, then subtracts the revenue
          from surplus sales separately. These euro amounts exclude retail tariffs. Tiny near-zero capacities can
          reflect solver precision.
        </p>
        {zone === 'IE' && plan === 2025 && buyers === 10 && palette === 'p1' && (
          <p>
            The <a href={paper + '#page=5'}>paper</a> quotes a 54% premium at 98% matching. Its{' '}
            <a href={data}>Irish results file</a> gives €{euros(sheet.cases.p1[6].gross)} versus €
            {euros(selected.annual.gross)}, or{' '}
            {procurement({ sheet, matching: 'cfe98', palette: 'p1' }).relative.toFixed(1)}%. This table follows the
            file.
          </p>
        )}
        <p>
          <a href={archive}>Results ZIP</a> ·{' '}
          <code className="matching-path">
            csvs/{buyers}/{plan}/{zone}/{palette}/summary.csv
          </code>{' '}
          · {matching} · <a href={code}>Model and configuration</a> · Adapted under{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
        </p>
        <p>
          In France, <a href={edf}>EDF tracked consumption at Paris 2024 sites</a> against renewable generation hour by
          hour. Its report gives no matching price for that contract.
        </p>
      </details>
    </section>
  )
}
