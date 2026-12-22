import { useRanking } from '../useRanking.tsx'
import { amount, total } from '../../model/resources/format.ts'
import {
  annualFee,
  drance,
  grandMaison,
  reserveTerms,
  scaleStore,
  waterBalance,
  type ReserveYear,
} from '../../model/resources/storage-plants.ts'
import record from '../../data/atlas/resources/storage-plants.json'
import './storage-plants.css'

const { sources, participants, years } = record
const table: ReserveYear[] = record.reserve
const order = (n: number) => sources['swiss-26.pdf'] + '#page=' + n
const local = (country: string, id: string) => '/planet/energy/?country=' + country + '&plant=' + id + '#plants'
const headNote = sources['swiss-nantHead.html']
export function CatalogueNote({ id }: { id: string }) {
  if (id === drance.id)
    return (
      <p className="res-foot">
        GloHydroRes lists 71.1 m. <a href={headNote}>Project engineer AFRY</a> gives up to 395 m between reservoirs.
        Head <a href={sources['swiss-2025.html']}>varies with water level</a>. The energy conversion is withheld.{' '}
        <a href="#storage-plants">Operating data ↑</a>
      </p>
    )
  if (id === grandMaison.id)
    return (
      <p className="res-foot">
        <a href={grandMaison.url}>EDF</a> gives {total(grandMaison.mw)} MW at Grand’Maison. The table keeps the
        inventory’s {total(1690)} MW. <a href="#storage-plants">Reservoir limits ↑</a>
      </p>
    )
  return null
}

function Dispatch() {
  const ranking = useRanking('year')
  const sorted = ranking.sort(years, {
    year: (r) => r.year,
    output: (r) => r.output,
    pump: (r) => r.pumped,
    ratio: (r) => waterBalance(r).ratio,
    turns: (r) => waterBalance(r).turns,
  })
  const recent = years.at(-1)!
  const balance = waterBalance(recent)
  return (
    <div>
      <div className="res-line">
        <h3>Nant de Drance · Switzerland</h3>
        <a href={local('CHE', drance.id)}>Plant map ↓</a>
      </div>
      <p className="sub">
        <a href={drance.url}>
          {drance.gwh} GWh stored · {total(drance.mw)} MW
        </a>{' '}
        · <a href={sources['swiss-nantNote.pdf']}>14 years to build · ≈CHF 2bn</a>
      </p>
      <div className="scroll">
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('year', 'Year')}</th>
              <th>{ranking.heading('pump', 'Pumped · GWh')}</th>
              <th>{ranking.heading('output', 'Output · GWh')}</th>
              <th>{ranking.heading('ratio', 'Out / in')}</th>
              <th>{ranking.heading('turns', 'Fills')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const { ratio, turns } = waterBalance(r)
              return (
                <tr key={r.year}>
                  <th scope="row">
                    <a href={r.url}>{r.year}</a>
                  </th>
                  <td>
                    <a href={r.url}>{total(r.pumped)}</a>
                  </td>
                  <td>
                    <a href={r.url}>{total(r.output)}</a>
                  </td>
                  <td>
                    <a href={r.url}>{(100 * ratio).toFixed(1)}%</a>
                  </td>
                  <td>
                    <a href={r.url}>{turns.toFixed(1)}×</a>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        In {recent.year}, pumping used <b>{total(-balance.net)} GWh</b> more than the plant returned. Annual generation
        equalled <a href={sources['swiss-2025.html']}>{balance.turns.toFixed(1)} full stores</a>. Machine availability
        was <a href={recent.url}>61%</a>.
      </p>
      <details>
        <summary>Storage limits · Nant de Drance and Grand’Maison</summary>
        <p>
          <a href={drance.url}>Nant de Drance</a> switches from full pumping to full generation in five minutes. Output
          divided by pumping is a calendar-year ratio. Water inflows and changes in storage affect it. Equivalent fills
          divide annual generation by {drance.gwh} GWh, independent of how often the lake actually emptied.
        </p>
        <p>
          In France, <a href={grandMaison.url}>EDF’s Grand’Maison</a> delivers up to {total(grandMaison.mw)} MW. The
          upper reservoir holds {grandMaison.upper} million m³ and the lower one {grandMaison.lower} million. Water
          available for pumping also depends on the lower lake’s level.{' '}
          <a href={local('FRA', grandMaison.id)}>Plant inventory</a> ·{' '}
          <a href="/planet/storage/?country=FRA&reservoir=3412#reservoirs">Monthly storage</a>.
        </p>
      </details>
    </div>
  )
}

function Rights() {
  const rank = useRanking('mwh')
  const sorted = rank.sort(participants, { name: (r) => r.name, share: (r) => r.share, mwh: (r) => r.mwh })
  const count = participants.filter((p) => p.mwh > 0).length
  const limit = reserveTerms(table.at(-1)!.gwh)
  return (
    <details>
      <summary>Winter 2026/27 · {count} parties owe a reserve</summary>
      <p>
        <a href={order(7)}>1 February to 15 May 2027</a> · <a href={order(5)}>At least 3 MW per GWh</a> implies{' '}
        {total(limit.minMw)} MW of available plant capacity under the rule. One linked hydro system may hold up to 30%,
        or {total(limit.limitGwh)} GWh.
      </p>
      <div className="scroll res-table-wrap">
        <table className="res-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Participant', true)}</th>
              <th>{rank.heading('share', 'Share')}</th>
              <th>{rank.heading('mwh', 'MWh')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.name}>
                <th scope="row">
                  <a href={order(r.page)}>{r.name}</a>
                </th>
                <td>
                  <a href={order(r.page)}>{r.share.toFixed(5)}%</a>
                </td>
                <td>
                  <a href={order(r.page)}>{total(r.mwh)}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Allocations apply to participants. They may <a href={order(4)}>transfer obligations</a> or use other reservoirs
        under the directive. Seven listed parties have zero allocation. ElCom’s title and dated window correspond to
        2026/27. The first page also repeats the prior year’s label.
      </p>
    </details>
  )
}
function Reserve() {
  const rank = useRanking('year')
  const sorted = rank.sort(table, {
    year: (r) => r.start,
    power: (r) => r.gwh,
    price: (r) => r.eur,
    total: (r) => annualFee(r),
  })
  const last = table.at(-1)!
  return (
    <div>
      <div className="res-line">
        <h3>Swiss winter hydropower reserve</h3>
        <a href={order(1)}>ElCom ↗</a>
      </div>
      <p className="sub">Fee to hold water back · Dispatch paid separately</p>
      <div className="scroll">
        <table className="res-table">
          <thead>
            <tr>
              <th>{rank.heading('year', 'Winter')}</th>
              <th>{rank.heading('power', 'GWh')}</th>
              <th>{rank.heading('price', '€/MWh')}</th>
              <th>{rank.heading('total', '€m')}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.start}>
                <th scope="row">
                  <a href={r.url}>
                    {r.start}/{(r.start + 1) % 100}
                  </a>
                </th>
                <td>
                  <a href={r.url}>{total(r.gwh)}</a>
                </td>
                <td>
                  <a href={r.url}>{r.eur?.toFixed(2) ?? '—'}</a>
                </td>
                <td>
                  <a href={r.url}>{annualFee(r)?.toFixed(2) ?? '—'}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        The <a href={order(1)}>2026/27 obligation</a> reserves {total(last.gwh)} GWh out of 8,160 GWh eligible. ElCom
        sets the fee separately. Payments shown are estimates at the published rates.
      </p>
      <Rights />
      <details>
        <summary>Auction prices and the move to mandatory reserves</summary>
        <p>
          <a href={sources['swiss-reserve24.html']}>Swissgrid</a> procured water by tender through 2024/25. Annual fee
          in millions of euros ≈ GWh × €/MWh ÷ 1,000. The table uses the published annual average. Tranche prices are
          rounded. Reserve fees buy availability, with no energy delivery implied.
        </p>
        {table
          .filter((r) => r.parts)
          .map((r) => (
            <p key={r.start}>
              <a href={r.url}>
                {r.start}/{(r.start + 1) % 100}
              </a>{' '}
              · {r.parts!.map(([gwh, rate]) => gwh + ' GWh at €' + rate.toFixed(2) + '/MWh').join(' · ')}
            </p>
          ))}
        <p>
          In <a href={sources['swiss-25.pdf']}>2025/26</a> a mandatory allocation replaced auctions. The original 250
          GWh fell to 246.53 GWh after excluding Edison’s 3,467.16 MWh.{' '}
          <a href={sources['swiss-annual25.pdf'] + '#page=24'}>ElCom</a> reports €64.44/MWh on the final volume.
        </p>
        <p>
          For <a href={order(5)}>2026/27</a> the regulator uses 1.3 times the average spread between first- and
          second-quarter Swiss baseload futures, with a fallback if quotes are insufficient. The directive gives no
          final rate.
        </p>
      </details>
    </div>
  )
}
export function StoragePlants({ weeklyTwh, peakGw }: { weeklyTwh?: number; peakGw?: number }) {
  const ratio = weeklyTwh != null && peakGw != null ? scaleStore({ weeklyTwh, peakGw }) : undefined
  return (
    <div className="res-rule storage-plants" id="storage-plants">
      <div className="res-split">
        <Dispatch />
        <Reserve />
      </div>
      {ratio && (
        <p className="res-foot">
          For scale, the <a href="#reliability">selected French week</a> requires <b>{amount(ratio.energy)}×</b> Nant de
          Drance’s energy capacity and <b>{amount(ratio.power)}×</b> its peak output in the ideal-store calculation. The
          comparison assumes no Swiss supply to France.
        </p>
      )}
    </div>
  )
}
