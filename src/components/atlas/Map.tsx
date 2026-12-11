import { useState } from 'react'
import world from 'world-atlas/countries-110m.json'
import { Globe } from '../Globe.tsx'
import { indicatorURL, reported, legend, short, type Location, type Point } from '../../atlas/format.ts'

type Layer = { name: string; id: string; unit: string; year: number; rows: (Location & { value: number })[] }
const mapped = new Set(world.objects.countries.geometries.map((g) => ('id' in g ? String(g.id) : '')))
const palette = ['#ddf0ec', '#a0d8c9', '#51b6ae', '#208893', '#175b78', '#102f51']
export function MapView({ layers }: { layers: Layer[] }) {
  const [selected, setSelected] = useState(0)
  const [hover, setHover] = useState<string>()
  const layer = layers[selected]
  const rows = layer.rows.filter((r) => r.numeric && mapped.has(r.numeric))
  const { cuts, kind } = legend({ values: rows.map((r) => r.value) })
  const colors = cuts.map((_, i) => palette[cuts.length === 1 ? 3 : Math.round((i * 5) / (cuts.length - 1))])
  const fills = Object.fromEntries(
    rows.filter((r) => r.numeric).map((r) => [r.numeric, colors[cuts.filter((c) => c <= r.value).length - 1]]),
  )
  const hit = hover && rows.find((p) => p.numeric === hover)
  return (
    <section className="map-view">
      <div className="map-bar">
        {layers.length > 1 ? (
          <select aria-label="Map indicator" value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
            {layers.map((l, i) => (
              <option key={l.id} value={i}>
                {l.name}
              </option>
            ))}
          </select>
        ) : (
          <strong>{layer.name}</strong>
        )}
        <span>{layer.year}</span>
      </div>
      <div className="orb">
        <Globe
          marks={[]}
          arcs={[]}
          color="#14576d"
          spin={false}
          focus={[21, 30]}
          fills={fills}
          picked={hover}
          onHover={(h) => setHover(h?.id)}
          onPick={(p) => {
            const place = rows.find((r) => r.numeric === p?.id)
            if (place && p) window.location.assign(place.url)
          }}
        />
      </div>
      <div className="caption">
        {hit ? (
          <b>
            {hit.name} · {reported({ id: layer.id, value: hit.value, compact: true })} {layer.unit}
          </b>
        ) : (
          'Drag to rotate · Select a shaded country'
        )}
      </div>
      <div className="scale">
        {colors.map((color, i) => (
          <div key={color}>
            <i style={{ background: color }} />
            {layer.id === 'undernourishment' && cuts[i] === 2.5 ? '≤2.5' : short(cuts[i])}
          </div>
        ))}
      </div>
      <a className="caption" href={indicatorURL(layer.id) + '#comparison'}>
        {layer.unit} · {kind} · {layer.id === 'undernourishment' ? 'Reporting floor at 2.5%' : 'Lower bounds'} · {rows.length + ' of ' + layer.rows.length + ' mapped ↗'}
      </a>
    </section>
  )
}

export function Partners({
  home,
  partners,
  product,
  incoming,
}: {
  home: Location
  product?: string
  incoming: boolean
  partners: (Location & { share: number })[]
}) {
  const [hover, setHover] = useState<string>()
  const marks = partners.flatMap((p) => (p.numeric && p.point ? [{ place: p.numeric, point: p.point, label: p.name, share: p.share }] : []))
  const arcs = marks
    .slice(0, 8)
    .map((m) => (incoming ? { from: m.point, to: home.point as Point } : { from: home.point as Point, to: m.point }))
  const hit = partners.find((r) => r.numeric === hover && hover)
  return (
    <div>
      <Globe
        marks={marks}
        dots={4}
        arcs={arcs}
        picked={home.numeric}
        color="#096d77"
        spin={false}
        focus={home.point ?? null}
        onHover={(h) => setHover(h?.id)}
        onPick={(p) => {
          const loc = partners.find((r) => r.numeric === p?.id)
          if (loc && p) window.location.assign(loc.url)
        }}
      />
      <div className="caption">
        {hit
          ? hit.name + ' · ' + short(hit.share * 100) + '%'
          : (incoming ? 'Leading mapped suppliers' : 'Leading mapped buyers') + ' · ' + (product ?? 'All goods')}
      </div>
    </div>
  )
}
