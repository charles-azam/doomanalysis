import { useNearbySection } from '../earth/useNearbySection.ts'
import { lazy, useMemo, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import { DeferredChart } from './DeferredChart.tsx'
import { useBinary } from '../earth/useGrid.ts'
import { globalView, magnify, positionInUrl, type Coordinate, type View } from '../../model/earth/field.ts'
import { mapToPixel } from '../../model/earth/projection.ts'
import { amount, total, share as saveSection, valid } from '../../model/resources/format.ts'
import {
  type CoastalZone,
  type FarmLayer,
  type Port,
  type SeaGrids,
  type SalmonSite,
  marineSources as sources,
  siteUrl,
  portUrl,
  marineCell,
  farmLabels,
  farmLayer,
  blockKm2,
  coastPoint,
  closestPort,
  thermalLabel,
  farmAt,
  sampleName,
} from '../../model/resources/aquaculture.ts'
import { useFile } from './useFile.ts'
import { ZoneAccount, NorwegianFarms, SalmonCosts } from './FarmAccounts.tsx'
import { FarmRights } from './FarmEconomics.tsx'
import { capacityRule, auctionSource } from '../../model/resources/auctions.ts'
import sourceAreas from '../../data/atlas/resources/aquaculture.json'
import './aquaculture.css'

const FieldMap = lazy(() => import('../earth/FieldMap.tsx'))
const zones: Record<string, CoastalZone> = sourceAreas
const options = Object.keys(farmLabels) as FarmLayer[]
const layers = Object.fromEntries(options.map((k) => [k, farmLayer(k)])) as Record<
  FarmLayer,
  ReturnType<typeof farmLayer>
>
const noSites: SalmonSite[] = []
function useSeaGrid(key: keyof SeaGrids, active: boolean) {
  const layer = layers[key]
  const layerData = useBinary(active ? layer.url : undefined, layer.width ** 2)
  const raw = layerData?.result
  const grid = useMemo(() => (raw ? new Uint16Array(raw) : undefined), [raw])
  return { grid, error: !!layerData?.error }
}

function focus({ point, zoom }: { point: Coordinate; zoom: number }) {
  return magnify({ view: globalView, ratio: zoom, pivot: mapToPixel({ point, view: globalView }), center: true })
}
function SiteDots({ sites, view }: { sites: SalmonSite[]; view: View }) {
  const dots = useMemo(() => sites.map((s) => mapToPixel({ point: s.point, view: globalView })), [sites])
  if (view.k < 4) return null
  return (
    <g fill="#9d4425" stroke="#fff" strokeWidth={0.85 / view.k}>
      {dots.map(([x, y], i) => {
        const px = view.x + x * view.k,
          py = view.y + y * view.k
        return px < 0 || py < 0 || px > 960 || py > 480 ? null : (
          <circle key={sites[i].id} cx={x} cy={y} r={Math.min(3, view.k / 4 + 0.6) / view.k} />
        )
      })}
    </g>
  )
}
function BlockReading({
  point,
  grids,
  sites,
  ports,
  error,
  showPoint,
}: {
  point: Coordinate
  grids: SeaGrids
  sites: SalmonSite[]
  ports?: Port[] | null
  error: boolean
  showPoint: (point: Coordinate) => void
}) {
  const cell = marineCell({ point, grids })
  const nearest = (cell.depth || cell.cold) && ports ? closestPort({ ports, center: cell.center }) : undefined
  const farm = farmAt({ sites, point })
  const loading = !error && (!grids.depth || !grids.finfish || !grids.bivalves)
  function row(label: string, n: number | undefined, href: string, isFinal = false) {
    if (n == null) return null
    return (
      <div className={'aqua-stage' + (isFinal ? ' final' : '')}>
        <span>{label}</span>
        <span className="aqua-track" aria-hidden="true">
          <i style={{ width: n + '%' }} />
        </span>
        <a href={href}>{n}</a>
        <a href={href} title="Approximate spherical area, weighted by sample count">
          {amount(blockKm2({ center: cell.center, count: n }))}
        </a>
      </div>
    )
  }
  return (
    <div className="aqua-reading">
      {farm && (
        <div className="aqua-site-readout">
          <h3>
            {farm.km > 0.01 ? (
              <button type="button" className="res-link" onClick={() => showPoint(farm.site.point)}>
                {farm.site.name} · {amount(farm.km)} km
              </button>
            ) : (
              farm.site.name
            )}
          </h3>
          <a href={siteUrl}>
            Site {farm.site.id} · {total(farm.site.cap)} t cap
          </a>
          <div>
            <a href="#rights">Area {farm.site.area}</a> ·{' '}
            <a href={auctionSource.limits}>2026 capacity · {capacityRule({ area: farm.site.area })}</a>
          </div>
          <div>
            30″ at the registered point · <a href="#salmon">{sampleName[farm.site.sample]}</a>
          </div>
        </div>
      )}
      <div className="aqua-stage caption">
        <strong>5′ block</strong>
        <span>Samples</span>
        <span>≈ km²</span>
      </div>
      {error && <p className="sub">A context layer could not load.</p>}
      {loading ? (
        <p className="sub">Reading the coastal model…</p>
      ) : cell.depth == null ? (
        <p className="sub">No shallow sample in this block.</p>
      ) : (
        <>
          {row('Depth ≤ 200 m', cell.depth, sources.depth)}
          {row('With oxygen filter', cell.finfish?.early, sources.oxygen)}
          {row('Finfish retained', cell.finfish?.kept, sources.finfish, true)}
          {row('With food filter', cell.bivalves?.early, sources.plankton)}
          {row('Bivalves retained', cell.bivalves?.kept, sources.bivalves, true)}
          <p className="res-foot">Two separate filters on the same shallow water. The retained areas can overlap.</p>
        </>
      )}
      <div className="aqua-context">
        <small>Sea surface · coldest and warmest monthly means</small>
        {cell.cold && cell.warm ? (
          <div>
            <a href={sources.climate}>{thermalLabel(cell.cold)}</a> –{' '}
            <a href={sources.climate}>{thermalLabel(cell.warm)}</a>
          </div>
        ) : (
          <p className="sub">
            {grids.cold && grids.warm
              ? 'Outside the ¼° temperature grid'
              : error
                ? 'Temperature unavailable'
                : 'Reading sea temperatures…'}
          </p>
        )}
        <small>
          <a href={sources.temperature}>NOAA · 1991–2020</a>
        </small>
      </div>
      {nearest ? (
        <div className="aqua-context">
          <small>
            Nearest <a href={sources.coordinates}>PortWatch port</a> · straight line from block centre
          </small>
          <div>
            <a href={'https://portwatch.imf.org/pages/' + nearest.port.page}>
              {nearest.port.name}, {nearest.port.country}
            </a>{' '}
            · {nearest.km < 0.5 ? 'under 1' : total(Math.round(nearest.km))} km
          </div>
        </div>
      ) : (
        ports === null && <p className="sub">Port data unavailable.</p>
      )}
      {point[0] >= 3 && point[0] <= 33 && point[1] >= 56 && point[1] <= 73 && sites.length > 0 && (
        <p className="res-foot">
          <i className="aqua-dot" /> <a href="#salmon">Norwegian salmon sites</a> · zoom in for points
        </p>
      )}
    </div>
  )
}

function Filters() {
  return (
    <details className="aqua-method res-rule">
      <summary>Depth, growth and competing uses · how the filters work</summary>
      <div className="res-split">
        <div>
          <h3>Two routes through shallow water</h3>
          <p className="res-foot">
            Both begin with the study’s <a href={sources.depth}>0–200 m mask</a>. Finfish exclude dissolved oxygen below{' '}
            <a href={sources.oxygen}>4.41 mg/L at 30 m</a>. The study passes missing oxygen values.
          </p>
          <p className="res-foot">
            Bivalves such as mussels need suspended food. The <a href={sources.plankton}>2003–14 chlorophyll screen</a>{' '}
            requires at least 2 mg/m³ on average and at least 1 mg/m³ in 11 or more monthly means.
          </p>
          <p className="res-foot">
            The <a href={sources.exclusions}>final layers</a> also screen oil installations, busy shipping and selected
            protected areas. They apply growth index thresholds of 2 for finfish and 1 for bivalves, based on species
            suited to <a href={sources.growth}>1982–2011 temperatures</a>.
          </p>
        </div>
        <div>
          <h3>Reading one block</h3>
          <p className="res-foot">
            A 5′ block contains 100 samples at 30″ resolution. Approximate area uses its share of retained samples times
            the spherical area of that block at its latitude. A zero means the model retained none.
          </p>
          <p className="res-foot">
            <a href={sources.temperature}>NOAA PSL, Boulder, Colorado, USA</a> supplies the 1991–2020 temperature
            record. The later temperatures and port distances are separate from the study.
          </p>
          <p className="res-foot">
            <a href={sources.ports}>International Monetary Fund · PortWatch ports database</a> ·{' '}
            <a href={sources.terms}>IMF data terms</a>. We rounded <a href={portUrl}>port coordinates</a> to six decimal
            places and calculated straight-line distances. These can cross land. Local landing sites can be closer.
          </p>
          <p className="res-foot">
            <a href={sources.archive}>
              Gentry et al. · SNAPP, Mapping the Global Potential for Marine Aquaculture · KNB
            </a>
            . We grouped their samples, reconstructed the intermediate filters and added the site comparison.{' '}
            <a href={sources.archiveTerms}>KNB terms</a> ·{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 · atlas layers derived from KNB</a>.
          </p>
        </div>
      </div>
    </details>
  )
}

export function Aquaculture(props: DeskProps) {
  const { active, ref } = useNearbySection({ ids: ['aquaculture', 'salmon', 'rights', 'farm-costs'] })
  const { id, choose } = props
  const [layer, select] = useState<FarmLayer>(() => valid({ key: 'farm', labels: farmLabels, fallback: 'finfish' }))
  const [reset, remount] = useState(0)
  const sites = useFile<SalmonSite[]>(active ? siteUrl : undefined)
  const ports = useFile<Port[]>(active ? portUrl : undefined)
  const depth = useSeaGrid('depth', active),
    finfish = useSeaGrid('finfish', active),
    bivalves = useSeaGrid('bivalves', active),
    cold = useSeaGrid('cold', active),
    warm = useSeaGrid('warm', active)
  const grids = { depth: depth.grid, finfish: finfish.grid, bivalves: bivalves.grid, cold: cold.grid, warm: warm.grid }
  const error = [depth, finfish, bivalves, cold, warm].some((item) => item.error)
  const start = coastPoint({ zone: zones[id], layer })
  const initial = useMemo(() => (start ? focus({ point: start, zoom: 8 }) : undefined), [start])
  function change(key: FarmLayer) {
    const pin = start && !positionInUrl(new URL(location.href)) ? { lon: start[0], lat: start[1] } : undefined
    select(key)
    saveSection({ section: 'aquaculture', values: { farm: key, ...pin } })
  }
  function locate(country: string, point: Coordinate | undefined, next: FarmLayer, zoom: number) {
    if (country !== id) choose(country)
    const view = point ? focus({ point, zoom }) : globalView
    select(next)
    saveSection({
      section: 'aquaculture',
      values: {
        lat: point?.[1] ?? null,
        lon: point?.[0] ?? null,
        view: [view.k, view.x, view.y].map((n) => n.toFixed(5)).join(','),
        farm: next,
      },
    })
    window.dispatchEvent(new Event('atlas-position'))
    remount((n) => n + 1)
    document.getElementById('aquaculture')?.scrollIntoView()
  }
  function openZone(code: string, next: FarmLayer = layer) {
    const pin = coastPoint({ zone: zones[code], layer: next })
    locate(code, pin, next, 8)
  }
  function showPoint(point: Coordinate) {
    locate('NOR', point, 'finfish', 30)
  }
  return (
    <section ref={ref} id="aquaculture" className="res-chapter aqua" tabIndex={active ? undefined : 0}>
      <DeferredChart title="Coastal aquaculture" active={active}>
        <FieldMap
          {...props}
          key={reset}
          layer={layers[layer]}
          startPoint={start}
          initial={initial}
          heading="Coastal aquaculture"
          onPin={() => saveSection({ section: 'aquaculture', values: {} })}
          overlay={(view) => <SiteDots sites={sites ?? noSites} view={view} />}
          onSample={(point) => farmAt({ sites: sites ?? noSites, point })?.site.name}
          tools={
            <select
              value={layer}
              aria-label="Aquaculture layer"
              onChange={(event) => change(event.currentTarget.value as FarmLayer)}
            >
              {options.map((k) => (
                <option key={k} value={k}>
                  {farmLabels[k]}
                </option>
              ))}
            </select>
          }
        >
          {({ point }) => (
            <BlockReading
              point={point}
              sites={sites ?? noSites}
              ports={ports}
              grids={grids}
              error={error}
              showPoint={showPoint}
            />
          )}
        </FieldMap>
      </DeferredChart>
      <Filters />
      <ZoneAccount {...props} zones={zones} locate={openZone} />
      <NorwegianFarms sites={sites} locate={showPoint} />
      <FarmRights sites={sites} locate={showPoint} />
      <SalmonCosts />
    </section>
  )
}
