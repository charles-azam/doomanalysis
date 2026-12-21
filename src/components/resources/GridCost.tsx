import release from '../../data/atlas/resources/delivery.json'
import { total } from '../../model/resources/format.ts'

const { sources, cost } = release
const grid = sources['rte-safe25.pdf'] + '#page=34'
const market = sources['rte-safe25.pdf'] + '#page=55'
const tariff = sources['cre-2025.pdf'] + '#page=17'
const report = sources['bnetza26.pdf']
const germany = report + '#page=123'
const annual = cost.gridGWh
const latest = annual.at(-1)!
const first = 2025 - annual.length + 1
function Account({
  title,
  values,
  categories,
  source,
}: {
  title: string
  values: number[]
  categories: string[]
  source: string
}) {
  const sum = values.reduce((a, b) => a + b, 0)
  return (
    <>
      <div className="res-line">
        <h3>{title}</h3>
        <a href={source}>
          <b>€{total(sum)}m</b>
        </a>
      </div>
      <dl>
        {values.map((v, i) => (
          <div key={categories[i]}>
            <dt>{categories[i]}</dt>
            <dd>
              <a href={source}>€{total(v)}m</a>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}

export function GridCost() {
  return (
    <div className="grid-cost res-rule">
      <div className="res-split">
        <div>
          <div className="res-line">
            <h3>Grid curtailment · France</h3>
            <a href={grid}>GWh · RTE</a>
          </div>
          <div className="grid-history">
            {annual.map((v, i) => (
              <a
                href={grid}
                key={i}
                style={{ height: (100 * v) / latest + '%' }}
                aria-label={first + i + ', ' + v + ' GWh · RTE Figure 16'}
              >
                <b>{v}</b>
                <span>{first + i}</span>
              </a>
            ))}
          </div>
          <p className="res-foot">
            Onshore wind and solar held back with the grid fully available. Recent years are provisional.
          </p>
        </div>
        <div>
          <div className="res-line">
            <h3>Response to negative prices</h3>
            <a href={market}>RTE · 2025</a>
          </div>
          <p>
            French wind and solar operators reduced output by{' '}
            <a href={market}>
              <b>≈{total(cost.priceTWh[1] * 1000)} GWh</b>
            </a>{' '}
            when spot prices turned negative in 2025, up from <a href={market}>{total(cost.priceTWh[0] * 1000)} GWh</a>{' '}
            in 2024.
          </p>
          <p className="res-foot">
            Prices can turn negative even when lines have spare capacity. RTE estimates these two effects separately.
          </p>
        </div>
      </div>
      <div className="res-line res-rule">
        <h3>Congestion costs · 2025</h3>
        <small>Different accounting rules · € millions</small>
      </div>
      <div className="res-split grid-ledgers">
        <div>
          <Account
            title="France · domestic network"
            values={cost.france}
            categories={['Renewable curtailment', 'Network adjustments', 'Contracts before the day-ahead market']}
            source={tariff}
          />
          <p className="res-foot">
            <a href={tariff}>CRE</a> reports <b>{total(cost.adjustmentGWh)} GWh</b> of network adjustments at an average
            of <b>€{cost.adjustmentRate}/MWh</b>. This rate applies only to the second line.
          </p>
        </div>
        <div>
          <Account
            title="Germany · grid interventions"
            values={cost.germany[1]}
            categories={[
              'Redispatch at market plants',
              'Countertrading',
              'Reserving backup plants',
              'Running backup plants',
            ]}
            source={germany}
          />
          <p className="res-foot">
            <a href={report + '#page=24'}>Bundesnetzagentur</a> counts {total(cost.interventionsGWh)} GWh of
            interventions. This includes plants ramped up as well as plants turned down.
          </p>
        </div>
      </div>
      <details>
        <summary>Automatic controls and the cost of backup</summary>
        <p>
          France can cut output briefly where lines would otherwise need reinforcing for a few hours of peak generation.
          By 2025 RTE had installed <a href={grid}>{cost.naza} NAZA controllers</a> to limit output locally in real
          time, reducing the need to cut it in advance.
        </p>
        <p>
          Germany can increase generation on one side of a congested line and decrease it on the other. Countertrading
          uses offsetting electricity trades. The cost of keeping reserve plants available rose from{' '}
          <a href={germany}>€{cost.germany[0][2]}m in 2024</a> to <a href={germany}>€{cost.germany[1][2]}m in 2025</a>.
          It includes special grid equipment. The <a href={report + '#page=124'}>operating cost</a> includes the
          capacity reserve and special equipment.
        </p>
        <p>
          These are operating accounts. Neither gives a full cost of delivering electricity or a bill attributable
          solely to renewables. The French energy estimate and the regulator’s curtailment account use different scopes.
        </p>
      </details>
    </div>
  )
}
