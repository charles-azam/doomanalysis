import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import { caseCrops, gridMethod, inputsMethod, type CaseCrop } from '../../model/earth/land.ts'
import {
  gradeFile,
  gradeLedger,
  matchFile,
  systemKey,
  rasterSource,
  waterSystems,
  caseList,
  surfaces,
  surfaceList,
  classNames,
  cutoffs,
  suitableSource,
  exclusionFile,
  exclusionSource,
  coverSource,
  classSource,
  compareSystems,
  countryUnits,
  minCoverage,
  type Screen,
  type Scenario,
  type Matched,
  type Graded,
  type Surface,
} from '../../model/earth/access.ts'
import { quantity } from '../../model/earth/observations.ts'
import { useJSON } from './useGrid.ts'
import '../../styles/earth-access.css'

export function MissingMaize({ screen }: { screen: Screen }) {
  return (
    <p className="sub">
      Low-input maize withheld · FAO’s 30″ files for{' '}
      <a href={rasterSource({ ...screen, inputs: 'L', supply: 'R' })}>rain-fed</a> and{' '}
      <a href={rasterSource({ ...screen, inputs: 'L', supply: 'I' })}>irrigated</a> land are identical. The coarser
      series differ.
    </p>
  )
}
const ha = (area: number) => quantity(area, 5) + ' ha'
const sourceAmount = (v: number, href: string, label = countryUnits(v)) => (
  <a href={href} download title={ha(v)}>
    {label}
  </a>
)
type Lookup = { screen: Screen; name: string; id: string; data?: Graded; failed?: boolean }
export function AreaChoices({ screen, name, id, data, failed, select }: Lookup & { select: (k: Surface) => void }) {
  const row = gradeLedger(data?.[id])
  return (
    <div className="earth-ledger soil-pick">
      <div>
        <h3>{name}</h3>
        <span>Million ha</span>
      </div>
      {surfaceList.map((k, i) => (
        <div key={k} className={screen.surface === k ? 'is-shown' : ''}>
          <button
            type="button"
            onClick={() => select(k)}
            aria-pressed={screen.surface === k}
            title={'Map · ' + surfaces[k]}
          >
            {i === 3 ? 'Of which grass & shrub' : surfaces[k]}
          </button>
          {row ? sourceAmount(row[k], gradeFile(screen)!) : <span>{data || failed ? '—' : '…'}</span>}
          {row && row.all > 0 && <i aria-hidden style={{ width: (100 * row[k]) / row.all + '%' }} />}
        </div>
      ))}
      <p className="sub">
        {failed ? (
          'Area file unavailable.'
        ) : !row && data ? (
          'No matched land.'
        ) : (
          <>
            FAO index <a href={classSource}>&gt;55</a> ·{' '}
            {row && (
              <>
                <a href={gradeFile(screen)} download title={ha(row.graded) + ' / ' + ha(row.frame)}>
                  {quantity(row.coverage, 4)}%
                </a>{' '}
                graded ·{' '}
              </>
            )}
            <a href="#screen">Breakdown ↓</a>
          </>
        )}
      </p>
      <p className="sub">
        {screen.supply === 'I' ? 'Assumes sufficient irrigation water. ' : ''}Land can already support grazing or other
        uses.
      </p>
    </div>
  )
}
function Eligibility({ id, name, screen, data, failed }: Lookup) {
  const ledger = gradeLedger(data?.[id])
  const world = gradeLedger(data?.world)
  const file = gradeFile(screen)!
  const items = [
    ['all', 'Good or better', suitableSource],
    ['wdpa', 'Protected areas', exclusionSource],
    ['kba', 'Key biodiversity areas', exclusionSource],
    ['wet', 'Permanent wetlands', exclusionSource],
    ['trees', 'Tree cover >80%', exclusionSource],
    ['outside', 'After exclusions', exclusionSource],
    ['crop', 'Cropland · any crop', coverSource],
    ['grass', 'Grass & shrub cover', coverSource],
    ['other', 'Other cover', coverSource],
  ] as const
  return (
    <div>
      <h3>
        {waterSystems[screen.supply]} · {screen.inputs === 'H' ? 'High' : 'Low'} inputs
      </h3>
      <p className="sub">Million hectares · All graded cells for this system</p>
      <table className="soil-steps">
        <thead>
          <tr>
            <th>Index &gt;55</th>
            <th>{name}</th>
            <th>World</th>
          </tr>
        </thead>
        <tbody>
          {items.map(([key, title, href], i) => (
            <tr key={key} className={i === 5 || !i ? 'sum' : ''}>
              <th scope="row">
                <a href={href}>
                  {i >= 1 && i <= 4 ? '− ' : ''}
                  {title}
                </a>
              </th>
              {[ledger, world].map((r, j) => (
                <td key={j}>{r ? sourceAmount(r[key], file) : data || failed ? '—' : '…'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sub">
        FAO gives each 30″ cell one exclusion flag. The last three rows split the remaining area by cover.
      </p>
    </div>
  )
}
function SameLand({
  screen,
  id,
  name,
  apply,
}: {
  screen: Screen
  id: string
  name: string
  apply: (s: Scenario) => void
}) {
  const file = matchFile(screen.crop)
  const common = useJSON<Matched>(file)
  const shown = compareSystems({ crop: screen.crop, rows: common?.value?.[id] })
  return (
    <div className="soil-paired">
      <h3>{name} · Same land</h3>
      {shown ? (
        <>
          <p className="sub">Graded in every system · {sourceAmount(shown.graded, file)} Mha</p>
          <table className="soil-steps">
            <thead>
              <tr>
                <th>System</th>
                <th>Good+</th>
                <th>After exclusions</th>
              </tr>
            </thead>
            <tbody>
              {shown.cases.map((item) => (
                <tr key={systemKey(item)} className={systemKey(screen) === systemKey(item) ? 'active' : ''}>
                  <th scope="row">
                    <button
                      title="Use this system"
                      type="button"
                      aria-pressed={systemKey(screen) === systemKey(item)}
                      onClick={() => apply(item)}
                    >
                      {waterSystems[item.supply]} · {item.inputs === 'L' ? 'low' : 'high'}
                    </button>
                  </th>
                  <td>{sourceAmount(item.all, file)}</td>
                  <td>{sourceAmount(item.outside, file)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="soil-pass">
            <h4>Rain and irrigation</h4>
            <p className="sub">Land above the threshold after exclusions · Mha</p>
            <table className="soil-steps">
              <thead>
                <tr>
                  <th>Inputs</th>
                  <th title="Good in the rain-fed system only">Rain-fed only</th>
                  <th title="Good in both systems">Both</th>
                  <th title="Good in the irrigated system only">Irrigated only</th>
                </tr>
              </thead>
              <tbody>
                {shown.switches.map((r) => (
                  <tr key={r.inputs}>
                    <th scope="row">{r.inputs === 'H' ? 'High' : 'Low'}</th>
                    {[r.rain, r.both, r.irrigated].map((a, i) => (
                      <td key={i}>{sourceAmount(a, file)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="sub">
              “Irrigated only” assumes enough water. Check <a href="#plot">the pinned cell’s water need</a> and{' '}
              <a href={'/planet/water/?country=' + id}>freshwater supply →</a>
            </p>
          </div>
        </>
      ) : (
        <p className="sub">
          {common?.failed
            ? 'Comparison unavailable.'
            : common?.value
              ? 'No land graded in every system.'
              : 'Matching land…'}
        </p>
      )}
    </div>
  )
}
const columns = [
  ['coverage', 'Graded', '% of grid'],
  ['all', 'Good+', 'Mha'],
  ['share', 'Good+', '% of graded'],
  ['outside', 'After exclusions', 'Mha'],
  ['crop', 'Cropland', 'Mha'],
  ['grass', 'Grass & shrub', 'Mha'],
] as const
function ByCountry({ id, countries, choose, screen, data }: DeskProps & Lookup) {
  const order = useRanking('outside')
  const ranked = countries.flatMap((place) => {
    const row = gradeLedger(data?.[place.id])
    return row?.ranked ? [{ ...place, ...row }] : []
  })
  const rows = order.sort(ranked, {
    name: (r) => r.name,
    coverage: (r) => r.coverage,
    all: (r) => r.all,
    share: (r) => r.share,
    outside: (r) => r.outside,
    crop: (r) => r.crop,
    grass: (r) => r.grass,
  })
  const file = gradeFile(screen)!
  return (
    <details className="earth-method soil-rank">
      <summary>
        Compare {rows.length} economies · ≥{minCoverage}% graded · {waterSystems[screen.supply].toLowerCase()},{' '}
        {screen.inputs === 'L' ? 'low' : 'high'} inputs
      </summary>
      <p>
        Graded share uses the entire mapped FAO exclusion grid inside each border. Water, no cropland and missing
        classes reduce coverage. Cropland and grass & shrub columns exclude flagged areas.
      </p>
      <div className="earth-scroll">
        <table>
          <thead>
            <tr>
              <th>{order.heading('name', 'Country', true)}</th>
              {columns.map(([key, label, unit]) => (
                <th key={key}>
                  {order.heading(key, label)}
                  <small>{unit}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={id === r.id ? 'picked' : ''}>
                <td>
                  <button type="button" title={r.name} onClick={() => choose(r.id)}>
                    {r.name}
                  </button>
                </td>
                {columns.map(([key]) => (
                  <td key={key}>
                    {key === 'coverage' || key === 'share' ? (
                      <a
                        download
                        href={file}
                        title={
                          key === 'coverage' ? ha(r.graded) + ' / ' + ha(r.frame) : ha(r.all) + ' / ' + ha(r.graded)
                        }
                      >
                        {quantity(r[key], 4)}
                      </a>
                    ) : (
                      sourceAmount(r[key], file)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
type Props = DeskProps &
  Lookup & { changeCrop: (crop: CaseCrop) => void; apply: (s: Scenario) => void; open: () => void }
export function LandScreen(props: Props) {
  const { id, name, screen, data, failed, apply, open, changeCrop } = props
  const file = gradeFile(screen)
  const ledger = gradeLedger(data?.[id])
  return (
    <section className="earth-block soil-study" id="screen">
      <header>
        <h2>Land suitability</h2>
        <div className="earth-field-tools">
          <select
            aria-label="Suitability crop"
            value={screen.crop}
            onChange={(e) => changeCrop(e.target.value as CaseCrop)}
          >
            {caseList.map((c) => (
              <option key={c} value={c}>
                {caseCrops[c]}
              </option>
            ))}
          </select>
          <a href="#crop-map" onClick={open}>
            Map ↑
          </a>
        </div>
      </header>
      <p className="sub">
        <a href={suitableSource}>FAO &amp; IIASA · GAEZ v5</a> · Climate 2001–20 · Cover circa 2020 · Modelled
        suitability, before costs and land rights
      </p>
      {file && screen.crop === 'MZE' && <MissingMaize screen={screen} />}
      {file && (
        <>
          {failed ? (
            <p className="sub">Land account unavailable.</p>
          ) : data && !ledger ? (
            <p className="sub">{name} · No graded cells.</p>
          ) : (
            ledger && (
              <p className="sub">
                {name} ·{' '}
                <a href={file} download>
                  {countryUnits(ledger.graded)} of {countryUnits(ledger.frame)} Mha graded (
                  {quantity(ledger.coverage, 4)}%)
                </a>
                {ledger.ranked ? '' : ' · Partial coverage, omitted from ranking'}
              </p>
            )
          )}
        </>
      )}
      <div className="earth-pair">
        {file ? (
          <Eligibility {...props} />
        ) : (
          <p className="sub">
            No reliable low-input comparison.{' '}
            <button type="button" className="soil-high" onClick={() => apply({ ...screen, inputs: 'H' })}>
              Use high inputs →
            </button>
          </p>
        )}
        <SameLand {...{ name, id, screen, apply }} />
      </div>
      {file && data && (
        <>
          <ByCountry {...props} />
          <details className="earth-method">
            <summary>Grades, exclusions and matching</summary>
            <div className="earth-pair">
              <div>
                <table className="soil-steps">
                  <thead>
                    <tr>
                      <th>FAO class</th>
                      <th>Index</th>
                      <th>{name} · Mha</th>
                      <th>World · Mha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 0].map((g) => (
                      <tr key={g}>
                        <th scope="row">
                          <a href={classSource}>{classNames[g]}</a>
                        </th>
                        <td>{cutoffs[g] || '—'}</td>
                        {[id, 'world'].map((k) => (
                          <td key={k}>{data?.[k] ? sourceAmount(data[k][g][0], file) : '—'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <p>
                  “Good+” combines the three highest <a href={classSource}>index classes</a> (strictly above 55). The
                  index is specific to the crop and <a href={inputsMethod}>input level</a>.
                </p>
                <p>
                  <a href={exclusionFile}>One flag per cell</a> covers protected areas, key biodiversity areas,
                  permanent wetlands or dense trees. The totals depend on which flag FAO assigned. Unflagged land may
                  already serve farmers, pastoralists or ecosystems.
                </p>
                <p>
                  Some irrigated files mark extensive areas as “no cropland”. The system comparison uses the
                  intersection of valid grades. A single map uses that system’s full footprint. Each display cell covers
                  100 source cells, including any water.
                </p>
                <p>
                  Totals across crops or systems overlap. The model uses a{' '}
                  <a href={gridMethod}>climate and soil evaluation</a>. It assigns no value to fertilizer,
                  infrastructure, local rights, conversion or irrigation water.
                </p>
              </div>
            </div>
          </details>
        </>
      )}
      <div className="earth-credit">
        {file && (
          <>
            <a href={rasterSource(screen)}>Source raster ↗</a>
            <a href={file} download>
              All grades ↓
            </a>
          </>
        )}
        <a href={matchFile(screen.crop)} download>
          Matched areas ↓
        </a>
        <a href="/atlas/earth/readme.txt">Definitions</a>
      </div>
    </section>
  )
}
