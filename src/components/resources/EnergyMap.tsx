import { useState } from 'react'
import { useFile } from './useFile.ts'
import type { DeskProps } from '../AtlasDesk.tsx'
import { useRanking } from '../useRanking.tsx'
import FieldMap from '../earth/FieldMap.tsx'
import { useBinary } from '../earth/useGrid.ts'
import { cellAt, missing, type Coordinate } from '../../model/earth/field.ts'
import { energyLayers, fields, windColors, type MapKey } from '../../model/resources/energy-fields.ts'
import {
  energySources as source,
  landScreen,
  regionStyle,
  zoneReading,
  type SolarProfile,
  type WindZone,
} from '../../model/resources/energy.ts'
import { amount, total, share as saveSection } from '../../model/resources/format.ts'

type Props = DeskProps & { zones: WindZone[]; country?: SolarProfile; onSwitch: (key: MapKey) => void; initial: MapKey }
const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function SeasonChart({ name, profile }: { name: string; profile: SolarProfile }) {
  const { months } = profile
  const high = Math.max(...months)
  const low = Math.min(...months)
  const [month, hover] = useState<number>()
  const at = month ?? months.indexOf(low)
  const [focus, setFocus] = useState<number>()
  const selected = focus ?? at
  return (
    <div className="energy-season">
      <div className="res-line">
        <h3>{name} · Solar yield</h3>
        <span>
          {names[selected]} <b>{months[selected].toFixed(2)}</b>
        </span>
      </div>
      <div
        className="energy-months"
        role="group"
        aria-label="Average daily solar generation by month"
        onMouseLeave={() => hover(undefined)}
      >
        {months.map((v, i) => (
          <button
            type="button"
            key={i}
            style={{ height: (100 * v) / high + '%' }}
            className={selected === i ? 'current' : ''}
            aria-label={names[i] + ', ' + v.toFixed(2) + ' kWh per kWp per day'}
            title={names[i] + ' · ' + v.toFixed(2) + ' kWh/kWp/day'}
            onFocus={() => setFocus(i)}
            onBlur={() => setFocus(undefined)}
            onClick={() => hover(i)}
            onMouseEnter={() => {
              hover(i)
              setFocus(undefined)
            }}
          >
            <i aria-hidden>{names[i][0]}</i>
          </button>
        ))}
      </div>
      <p className="res-foot">
        <a href={source.workbook}>2020 study · kWh/kWp/day</a> · {names[months.indexOf(high)]} /{' '}
        {names[months.indexOf(low)]} {(high / low).toFixed(1)}×
      </p>
      {profile.scope && <p className="res-foot">Coverage {profile.scope}.</p>}
    </div>
  )
}

function zonePower(n?: number) {
  return n == null ? '—' : (n > 0 && n < 0.01 ? '<0.01' : amount(n)) + ' GW'
}
function WindLegend() {
  return (
    <div className="energy-wind-key">
      {windColors.map((c, i) => (
        <span key={c}>
          <i style={{ background: c }} />
          {regionStyle(i + 1)}
        </span>
      ))}
      <span>
        <i style={{ background: '#eaefef' }} />
        No zone
      </span>
    </div>
  )
}
function WindNote({
  zone,
  id,
  pick,
  locate,
  unmapped,
}: {
  zone?: WindZone
  id: string
  pick: (code: string) => void
  locate: (zone: WindZone) => void
  unmapped: boolean
}) {
  return (
    <div>
      <h3>{zone?.name ?? 'Offshore wind'}</h3>
      {zone ? (
        <>
          {unmapped && (
            <p className="res-foot">
              {zone.pin ? (
                <>
                  <b>Pin outside the mapped zone.</b>{' '}
                  <button type="button" className="res-link" onClick={() => locate(zone)}>
                    Locate at sea →
                  </button>
                </>
              ) : (
                'No 5′ cell centre assigned to this zone.'
              )}
            </p>
          )}
          <p className="sub">
            Technical capacity ·{' '}
            <a href={source.zoneSource}>
              {zone.sheet} · Row {zone.row}
            </a>
          </p>
          <dl className="energy-pairs">
            <div>
              <dt>Fixed · under 50 m</dt>
              <dd>
                <a href={source.zoneSource}>{zonePower(zone.fixed)}</a>
              </dd>
            </div>
            <div>
              <dt>Floating · 50–1,000 m</dt>
              <dd>
                <a href={source.zoneSource}>{zonePower(zone.floating)}</a>
              </dd>
            </div>
          </dl>
          {zone.id && zone.id !== id && (
            <button type="button" className="res-link" onClick={() => pick(zone.id!)}>
              Select {zone.id} →
            </button>
          )}
          {zone.floatingGIS != null && (
            <p className="res-foot">
              <b>Sources differ.</b> The <a href={source.offshore}>published polygons</a> sum to{' '}
              {zonePower(zone.floatingGIS)} floating. The table gives {zonePower(zone.floating)}.
            </p>
          )}
        </>
      ) : (
        <p className="sub">Select a coloured sea area to read its source zone.</p>
      )}
      <p className="res-foot">
        The World Bank assumes <a href={source.windMethod}>3 MW/km²</a> at 7–8 m/s and 4 MW/km² above 8 m/s. Local
        access, competing uses and connection costs can reduce buildable capacity.
      </p>
      <p className="res-foot">
        <a href="#offshore-zones">All reported zones ↓</a>
      </p>
    </div>
  )
}
function ZoneTable({ zones, locate, id }: Pick<Props, 'zones' | 'id'> & { locate: (z: WindZone) => void }) {
  const ranking = useRanking('floating')
  const ordered = ranking.sort(zones, { name: (r) => r.name, fixed: (r) => r.fixed, floating: (r) => r.floating })
  return (
    <details id="offshore-zones">
      <summary>{zones.length} World Bank zones · fixed and floating foundations</summary>
      <div className="scroll res-table-wrap" key={ranking.key}>
        <table className="res-table">
          <thead>
            <tr>
              <th>{ranking.heading('name', 'Zone', true)}</th>
              <th>{ranking.heading('fixed', 'Fixed')}</th>
              <th>{ranking.heading('floating', 'Floating')}</th>
              <th>Sheet</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((row) => (
              <tr key={row.sheet + row.row} className={id === row.id ? 'selected' : ''}>
                <th scope="row">
                  {row.id || row.pin ? (
                    <button type="button" onClick={() => locate(row)}>
                      {row.name}
                    </button>
                  ) : (
                    row.name
                  )}
                </th>
                <td>
                  <a href={source.zoneSource}>{zonePower(row.fixed)}</a>
                </td>
                <td>
                  <a href={source.zoneSource}>
                    {zonePower(row.floating)}
                    {row.floatingGIS != null ? '*' : ''}
                  </a>
                </td>
                <td>
                  <a href={source.zoneSource}>
                    {row.sheet} {row.row}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Source zones retain their own boundaries. Joint areas, overlapping claims and separate island zones stay
        separate. A dash means no estimate. The 5′ map takes the class at each cell centre and omits conflicting
        overlaps. Small zones may appear only in the table. The default pin selects a mapped cell near the zone’s
        geographic centre. It has no special development status.
      </p>
      <p>
        * The <a href={source.offshore}>GIS capacity fields</a> sum to 1,298.10 GW in the main US floating zone and 49.6
        MW off Kuwait. This table uses the <a href={source.zoneSource}>country workbook</a>. Areas and estimates are
        unsuitable for establishing jurisdiction.
      </p>
    </details>
  )
}
function LandReadout({ raw }: { raw?: number }) {
  if (raw == null) return null
  const { clear, remaining } = landScreen(raw)
  return (
    <div className="energy-pixel">
      <h3>Sites in this cell</h3>
      <p className="sub">100 source pixels · 30″ each</p>
      <dl className="energy-pairs">
        <div>
          <dt>Pass physical screen</dt>
          <dd>{clear}</dd>
        </div>
        <div>
          <dt>Also outside protected land and crops</dt>
          <dd>{remaining}</dd>
        </div>
      </dl>
    </div>
  )
}
type HeatRecords = Record<number, number[]>
function HeatSample({ index, sites }: { index: number; sites?: HeatRecords | null }) {
  const row = sites?.[index]
  return (
    <div>
      <h3>Surface heat flow</h3>
      {row ? (
        <>
          <dl className="energy-pairs">
            <div>
              <dt>Parent records</dt>
              <dd>{total(row[0])}</dd>
            </div>
            <div>
              <dt>{row[0] === 1 ? 'Reading' : 'Range'}</dt>
              <dd>{row[1] === row[2] ? total(row[1]) : total(row[1]) + ' to ' + total(row[2])} mW/m²</dd>
            </div>
          </dl>
          <p className="res-foot">
            Median from{' '}
            <a href={source.heat}>
              {row
                .slice(3)
                .map((v) => 'R24-P' + String(v).padStart(6, '0'))
                .join(' and ')}
            </a>
            .
          </p>
        </>
      ) : (
        <p className="sub">
          {sites === undefined
            ? 'Loading records…'
            : sites === null
              ? 'Source details unavailable.'
              : 'No measurements in this square.'}
        </p>
      )}
      <p className="res-foot">
        Electricity output depends on temperature at depth and how much water can flow through the rock.
      </p>
      <p className="res-foot">
        <a href="#hydro-heat">Reservoir depth and power ↓</a>
      </p>
    </div>
  )
}
export function EnergyMap({ zones, country, onSwitch, initial, ...props }: Props) {
  const { id, choose, countries } = props
  const [mode, show] = useState<MapKey>(initial)
  const [anchor, reset] = useState(0)
  const nationalZone = zones.find((z) => z.id === id)
  function locate(zone: WindZone) {
    if (zone.id && zone.id !== id) choose(zone.id)
    saveSection({
      section: 'energy-field',
      values: { lon: zone.pin?.[0] ?? null, lat: zone.pin?.[1] ?? null, view: null },
    })
    reset((n) => n + 1)
    window.dispatchEvent(new Event('atlas-position'))
    document.getElementById('energy-field')?.scrollIntoView()
  }
  const layer = fields[mode]
  const wind = mode === 'wind'
  const heat = mode === 'heat'
  const samples = useFile<HeatRecords>(heat ? '/atlas/resources/heat.json' : undefined)
  const screening = ['zones', 'physical', 'land'].includes(mode)
  const name = countries.find((c) => c.id === id)?.name ?? id
  const range = useBinary(wind ? fields.wind.url : screening ? fields.zones.url : undefined, 4320 * 4320)?.result
  function sample(point: Coordinate) {
    if (!range) return
    const raw = new Uint16Array(range)[cellAt({ point, width: 4320 }).index]
    return raw === missing ? undefined : raw
  }
  function atZone(point: Coordinate) {
    const code = sample(point)
    return code == null ? undefined : zones[zoneReading(code).index]
  }
  function pin(point: Coordinate) {
    saveSection({ section: 'energy-field', values: {} })
    if (!wind) return
    const zone = atZone(point)
    if (!zone?.id || zone.id === id) return
    choose(zone.id)
    saveSection({ section: 'energy-field', values: { lon: point[0], lat: point[1] } })
    window.dispatchEvent(new Event('atlas-position'))
  }
  return (
    <div className="energy-field" id="energy-field">
      <FieldMap
        key={anchor}
        {...props}
        startPoint={wind ? (nationalZone?.pin as Coordinate | undefined) : undefined}
        layer={layer}
        heading={wind ? 'Offshore wind' : heat ? 'Geothermal energy' : 'Solar power'}
        onPin={pin}
        onSample={wind ? (p) => atZone(p)?.name : undefined}
        legend={wind ? <WindLegend /> : undefined}
        tools={
          <select
            value={mode}
            aria-label="Resource layer"
            onChange={(event) => {
              const next = event.target.value as MapKey
              show(next)
              onSwitch(next)
            }}
          >
            {Object.entries(energyLayers).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        }
      >
        {({ point, value, loading }) =>
          heat ? (
            <HeatSample index={cellAt({ point, width: layer.width }).index} sites={samples} />
          ) : wind ? (
            <WindNote
              zone={atZone(point) ?? nationalZone}
              id={id}
              pick={choose}
              locate={locate}
              unmapped={!loading && range != null && !atZone(point)}
            />
          ) : (
            <>
              {screening ? <LandReadout raw={sample(point)} /> : null}
              {value != null && mode !== 'zones' && (
                <div className="energy-yield">
                  <h3>
                    {mode === 'sun'
                      ? 'Annual sunlight'
                      : mode === 'cost'
                        ? 'Lifetime cost'
                        : mode === 'season'
                          ? 'Seasonal swing'
                          : 'Annual yield at the pin'}
                  </h3>
                  {mode === 'sun' ? (
                    <p>
                      <b>{total(Math.round(value * 365))}</b> kWh/m² · Horizontal plane
                    </p>
                  ) : mode === 'cost' ? (
                    <p>
                      <b>US${value.toFixed(1)}</b>/MWh · <a href={source.book + '#page=33'}>25 years</a>
                    </p>
                  ) : mode === 'season' ? (
                    <p>
                      Best month <b>{amount(value)}×</b> weakest month
                    </p>
                  ) : (
                    <p>
                      <b>{total(Math.round(value * 365))}</b> MWh per MWp · 365 days
                    </p>
                  )}
                </div>
              )}
              {value == null && !loading && !screening && <p className="sub">No estimate for this cell.</p>}
              {country ? (
                <SeasonChart name={name} profile={country} />
              ) : (
                <p className="sub">No 2020 monthly profile for {name}.</p>
              )}
            </>
          )
        }
      </FieldMap>
      <nav className="energy-links energy-index" aria-label="Energy sections">
        <a href="#energy-country">Country comparisons</a>
        <a href="#energy-curves">Cost curves</a>
        <a href="#interconnection">US connection costs</a>
        <a href="#reliability">French winter demand</a>
        <a href="#matching">Clean power contracts</a>
        <a href="#delivery">Grid bottlenecks</a>
        <a href="#hydro">Hydropower</a>
        <a href="#small-hydro">Norwegian projects</a>
        <a href="#hydro-heat">Geothermal power</a>
      </nav>
      {heat ? (
        <details>
          <summary>Measurements and coverage</summary>
          <p>
            The <a href={source.heat}>2024 release, v2026.03</a> lists 91,182 rows. We count each parent ID once,
            leaving 71,934 records in 10,229 cells. The map uses the median of field{' '}
            <a href={source.heatFields + '#page=5'}>q</a> in each cell. For an even count it averages the middle two
            readings.
          </p>
          <p>
            Sampling is uneven. The map retains all quality classes, including negative values and local extremes.
            Colours saturate outside the scale. A reading describes heat passing through a surface in milliwatts per
            square metre. Converting that directly to electrical capacity would ignore drilling depth, rock properties
            and recovery.
          </p>
        </details>
      ) : wind ? (
        <ZoneTable zones={zones} locate={locate} id={id} />
      ) : (
        <details>
          <summary>Time periods, local land screens and generation costs</summary>
          <p>
            <a href={source.solar}>Global Solar Atlas · April 2026</a>. Sunlight measures incident energy on a
            horizontal square metre. Photovoltaic yield measures electricity per kW of peak panel rating. The historical
            record starts between 1994 and 2019 by region and ends in 2025. Annual output multiplies daily yield by 365.
          </p>
          <p>
            The <a href={source.book + '#page=25'}>2020 study</a> has its own observation periods. Its first screen
            removes rugged terrain, large water bodies, dense forest, heavily built land and remote areas over 25 km
            from a population cluster. The second also removes protected areas and cropland. The two yield layers
            average the remaining source pixels only. Cell counts include coastal water in the 100-pixel denominator.
          </p>
          <p>
            <a href={source.book + '#page=32'}>Cost assumptions from 2018</a> include US$15/kWp/year in operating costs.
            The model discounts at 7.5% for OECD countries and China, 10% elsewhere. It assumes output declines 0.8% in
            year one and 0.5% a year thereafter. It estimates generation cost even in some excluded areas. Financing,
            grid access, curtailment and storage require local analysis.
          </p>
          <p>
            Grids average valid source pixels at 5′ resolution. The map uses only covered cells. The seasonal layer
            averages local best-to-worst ratios. The monthly chart divides two country means and can differ.
          </p>
        </details>
      )}
    </div>
  )
}
