import { useState } from 'react'
import { useRanking } from '../useRanking.tsx'
import { fraction, share, total, valid } from '../../model/resources/format.ts'
import {
  annualBalance,
  balanceLabels,
  balances,
  metal,
  project,
  sizeAtRate,
  type Basis,
} from '../../model/resources/pelambres.ts'
import './tailings.css'

const descriptions = {
  ore: 'Million tonnes of material · Reserve tonnes as a share of the resource',
  copper: 'Estimated metal in the rock, before recovery or smelting',
  grade: 'Average copper content by mass, distinct from the minimum grade',
  price: 'Long-term copper prices used for the respective mine designs',
}
const current = balances.at(-1)!
const recent = annualBalance({ row: current, basis: 'ore' })
const previous = balances.at(-2)!
function ReserveRecord() {
  const [basis, set] = useState<Basis>(() => valid({ key: 'pelambres', labels: balanceLabels, fallback: 'ore' }))
  const rank = useRanking('year')
  const rows = rank.sort(
    balances.map((row) => annualBalance({ row, basis })),
    { year: (r) => r.year, resource: (r) => r.resource, reserve: (r) => r.reserve, share: (r) => r.share },
  )
  const decimals = basis === 'ore' ? 1 : 2
  const amount = (n: number) =>
    n.toLocaleString('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return (
    <div>
      <div className="res-line">
        <h3>Mineral inventory</h3>
        <select
          aria-label="Los Pelambres inventory measure"
          value={basis}
          onChange={(e) => {
            const next = e.currentTarget.value as Basis
            set(next)
            if (rank.key.startsWith('share') && ['price', 'grade'].includes(next))
              rank.set({ field: 'year', ascending: false })
            share({ section: 'tailings', values: { pelambres: next } })
          }}
        >
          {Object.entries(balanceLabels).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <p className="sub">{descriptions[basis]}</p>
      <div className="scroll">
        <table className="res-table tail-inventory">
          <thead>
            <tr>
              <th>{rank.heading('year', 'Year')}</th>
              <th>{rank.heading('resource', 'Resource')}</th>
              <th>{rank.heading('reserve', 'Reserve')}</th>
              {rows[0].share != null && <th>{rank.heading('share', 'Share')}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.year}>
                <th scope="row">
                  <a href={r.notes}>{r.year}</a>
                </th>
                <td>
                  <a href={r.resourcePage}>{amount(r.resource)}</a>
                </td>
                <td>
                  <a href={r.orePage}>{amount(r.reserve)}</a>
                </td>
                {r.share != null && (
                  <td>
                    <a href={r.orePage} className="tail-share" title={amount(r.reserve) + ' / ' + amount(r.resource)}>
                      <i>
                        <span style={{ width: 100 * r.share + '%' }} />
                      </i>
                      <span>{fraction({ value: r.reserve, sum: r.resource })}</span>
                    </a>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>What qualifies as a reserve · {current.year}</summary>
        <p>
          Antofagasta gives <a href={current.source + '#page=251'}>whole-mine estimates</a> as of 31 December. The
          resource includes reserves. The two cannot be added.
        </p>
        <p>
          At a <a href={recent.notes}>0.30% copper cut-off</a> the resource includes{' '}
          <a href={recent.resourcePage}>{total(current.resource.mi)} Mt measured and indicated</a> and{' '}
          <a href={recent.resourcePage}>{total(current.resource.inferred)} Mt inferred</a>. At a variable cut-off above
          0.35%, reserves comprise <a href={recent.orePage}>{total(current.reserve.proved)} Mt proved</a> and{' '}
          <a href={recent.orePage}>{total(current.reserve.probable)} Mt probable</a>. Published totals round separately.
        </p>
        <p>
          Contained copper ≈ rock mass × average copper grade. The reserve contains ≈{metal(current.reserve).toFixed(2)}{' '}
          Mt of copper from{' '}
          <a href={recent.orePage}>
            {total(current.reserve.tonnes)} Mt × {current.reserve.cu.toFixed(2)}%
          </a>
          . The resource pit used <a href={recent.notes}>${current.resource.price.toFixed(2)}/lb</a>. Both long-term
          prices are planning assumptions.
        </p>
      </details>
    </div>
  )
}
function Project() {
  const years = sizeAtRate({ oreMt: project.additionalOre, ktPerDay: project.proposedMean })
  return (
    <div>
      <div className="res-line">
        <h3>El Mauro · Tailings storage</h3>
        <a href={project.dam}>Mine operator ↗</a>
      </div>
      <p className="sub">
        Remaining storage for mill waste <a href={recent.notes}>limits the conversion of resources into reserves</a>.
      </p>
      <dl className="ore-facts tail-plan">
        <div>
          <dt>2025</dt>
          <dd>
            Antofagasta raised its reserve copper price from{' '}
            <a href={recent.notes}>
              ${previous.reserve.price.toFixed(2)} to ${current.reserve.price.toFixed(2)}/lb
            </a>
            . Ore reserves fell{' '}
            <a href={recent.orePage}>{(previous.reserve.tonnes - current.reserve.tonnes).toFixed(1)} Mt</a>, mainly
            through depletion.
          </dd>
        </div>
        <div>
          <dt>Dam</dt>
          <dd>
            The current design holds <a href={project.dam}>{total(project.existingTailings)} Mt</a> in total. The
            extension would raise this to <a href={project.filing}>{total(project.extendedTailings)} Mt</a>. These
            figures include material already deposited.
          </dd>
        </div>
        <div>
          <dt>Mine plan</dt>
          <dd>
            The <a href={project.filing}>US$2 billion filing</a> seeks roughly{' '}
            <a href={project.filing}>{total(project.additionalOre)} Mt more ore</a> to operate through{' '}
            <a href={project.filing}>{project.target}</a> without increasing average annual copper output.
          </dd>
        </div>
        <div>
          <dt>Review</dt>
          <dd>
            <a href={project.review}>Chile’s environmental authority</a> listed the extension under review on 12 August
            2026. We keep the proposed volume separate from both published estimates.
          </dd>
        </div>
      </dl>
      <details>
        <summary>Daily throughput, water & the {project.target} target</summary>
        <p>
          The <a href={project.filing}>December 2024 application</a> starts from a cumulative plan of{' '}
          {total(project.existingOre)} Mt. The proposed addition alone would take about <b>{years.toFixed(1)} years</b>{' '}
          at a constant {project.proposedMean} kt/day, or {total(project.additionalOre)} million tonnes ÷{' '}
          {total(project.proposedMean * 1000)} tonnes/day ÷ 365.
        </p>
        <p>
          The proposed {project.proposedMean} kt/day is an annual average. The daily peak would rise from{' '}
          {project.previousPeak} to {project.proposedPeak} kt/day. The plan also allows up to {total(project.maxWater)}{' '}
          L/s of desalinated water with a new pumping system. Actual timing depends on how quickly the dam fills. The
          operator’s <a href={project.dam}>existing design</a> runs to roughly {project.existingHorizon}.
        </p>
        <p>
          The extension’s filing amount is separate from the pipeline and 800 L/s works above. It cannot establish an
          all-in production cost or a final financing commitment.
        </p>
      </details>
    </div>
  )
}
export function Tailings() {
  return (
    <div className="res-split res-rule" id="tailings">
      <ReserveRecord />
      <Project />
    </div>
  )
}
