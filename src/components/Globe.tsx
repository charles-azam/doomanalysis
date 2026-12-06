import { useEffect, useRef } from 'react'
import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { Feature, FeatureCollection, Geometry, MultiLineString } from 'geojson'
import type { GeometryCollection, Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'
import type { WorldMark } from '../model/world.ts'

/** A place marked on the globe: a country (its ISO numeric code, shaded when the map has it) and a dot at `point`. */
export type GlobeMark = WorldMark
export type GlobeArc = { from: [number, number]; to: [number, number] }
/** A small warning triangle on a country, with a few words on why it is unlivable. */
export type GlobeSign = { point: [number, number]; label: string; color: string }
/** A small dot of local news on a country (a debt crisis, a peace that holds), in the colour of good or bad news. */
export type GlobeNews = { point: [number, number]; label: string; color: string }

type Country = Feature<Geometry, { name: string }>
const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const countries = (feature(topology, topology.objects.countries) as FeatureCollection<Geometry, { name: string }>).features as Country[]
const borders: MultiLineString = mesh(topology, topology.objects.countries, (a, b) => a !== b)
const graticule = geoGraticule10()

const channels = ({ hex }: { hex: string }): [number, number, number] => {
  const value = Number.parseInt(hex.replace('#', ''), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}
const hexToRgb = ({ hex }: { hex: string }): string => channels({ hex: hex }).join(', ')
const plainLand = '#dfdfda'

/**
 * A globe drawn on a canvas. Marked countries are shaded by their share, arcs join places, and the globe turns
 * to `focus`. It spins slowly while `spin` is true and nobody is dragging it. A click on a country calls `onPick`
 * with its ISO numeric code and name (or null on the sea). `land` is the colour of unmarked land; a new colour fades in.
 */
export function Globe({
  marks,
  arcs,
  color,
  focus,
  spin,
  onPick,
  onHover,
  land,
  scale,
  dots,
  picked,
  fills,
  signs,
  news,
}: {
  marks: GlobeMark[]
  arcs: GlobeArc[]
  color: string
  focus: [number, number] | null
  spin: boolean
  onPick?: (place: { id: string; name: string } | null) => void
  /** The country under the pointer, with the pointer's position in the canvas; null when it leaves. */
  onHover?: (hover: { id: string; name: string; x: number; y: number } | null) => void
  land?: string
  /** When given, a country is shaded by its share over this one (the largest share gets the full colour), on a square-root scale. */
  scale?: number
  /** When given, only the first marks get a dot and a label; the others are only shaded. */
  dots?: number
  /** A country (ISO numeric code) outlined in black. */
  picked?: string | null
  /** A colour per country (ISO numeric code), under the marks' shading. */
  fills?: Record<string, string>
  /** Warning signs with their words, drawn after the marks' dots; a sign whose words find no free place keeps only its triangle. */
  signs?: GlobeSign[]
  /** Local news: small dots, labelled last, where there is room. */
  news?: GlobeNews[]
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef({ rotation: [20, -15] as [number, number], dragging: false, moved: false, lastX: 0, lastY: 0, restUntil: 0, land: channels({ hex: plainLand }) })
  const input = useRef({ marks: marks, arcs: arcs, color: color, spin: spin, onPick: onPick, onHover: onHover, land: land ?? plainLand, scale: scale, dots: dots, picked: picked ?? null, fills: fills, signs: signs ?? [], news: news ?? [] })
  const target = useRef<[number, number] | null>(null)
  const longitude = focus === null ? null : focus[0]
  const latitude = focus === null ? null : focus[1]

  // The drawing loop reads what to draw from here, so a new set of marks never restarts it.
  useEffect(() => {
    input.current = { marks: marks, arcs: arcs, color: color, spin: spin, onPick: onPick, onHover: onHover, land: land ?? plainLand, scale: scale, dots: dots, picked: picked ?? null, fills: fills, signs: signs ?? [], news: news ?? [] }
  })

  // A new focus sets a target the globe eases towards; dragging cancels it.
  useEffect(() => {
    target.current = longitude === null || latitude === null ? null : [-longitude, -latitude * 0.6]
  }, [longitude, latitude])

  useEffect(() => {
    const element = canvas.current
    if (element === null) return
    const context = element.getContext('2d')
    if (context === null) return
    const projection = geoOrthographic().clipAngle(90).precision(0.4)
    const path = geoPath(projection, context)
    let frame = 0
    let size = 0

    const resize = (): void => {
      const ratio = window.devicePixelRatio || 1
      size = element.clientWidth
      element.width = Math.round(size * ratio)
      element.height = Math.round(size * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      projection.fitExtent(
        [
          [6, 6],
          [size - 6, size - 6],
        ],
        { type: 'Sphere' },
      )
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    resize()

    const draw = (time: number): void => {
      const now = input.current
      const view = state.current
      if (!view.dragging) {
        if (target.current !== null) {
          const [lambda, phi] = target.current
          const turn = ((lambda - view.rotation[0] + 540) % 360) - 180
          view.rotation = [view.rotation[0] + turn * 0.07, view.rotation[1] + (phi - view.rotation[1]) * 0.07]
          if (Math.abs(turn) < 0.05 && Math.abs(phi - view.rotation[1]) < 0.05) target.current = null
        } else if (now.spin && time > view.restUntil) {
          view.rotation = [view.rotation[0] + 0.06, view.rotation[1]]
        }
      }
      projection.rotate([view.rotation[0], view.rotation[1]])
      const rgb = hexToRgb({ hex: now.color })
      const wanted = channels({ hex: now.land })
      view.land = [view.land[0] + (wanted[0] - view.land[0]) * 0.04, view.land[1] + (wanted[1] - view.land[1]) * 0.04, view.land[2] + (wanted[2] - view.land[2]) * 0.04]
      const landFill = `rgb(${Math.round(view.land[0])}, ${Math.round(view.land[1])}, ${Math.round(view.land[2])})`
      const shares = new Map<string, number>()
      for (const mark of now.marks) shares.set(mark.place, Math.max(shares.get(mark.place) ?? 0, mark.share ?? 0.35))

      context.clearRect(0, 0, size, size)
      context.beginPath()
      path({ type: 'Sphere' })
      context.fillStyle = '#f7f7f5'
      context.fill()
      context.beginPath()
      path(graticule)
      context.strokeStyle = '#e9e9e6'
      context.lineWidth = 0.5
      context.stroke()
      for (const country of countries) {
        const share = shares.get(String(country.id))
        context.beginPath()
        path(country)
        const strength = now.scale === undefined ? 0.3 + 0.7 * Math.min(1, share ?? 0) : 0.14 + 0.86 * Math.sqrt(Math.min(1, (share ?? 0) / Math.max(now.scale, 1e-9)))
        const own = now.fills?.[String(country.id)]
        context.fillStyle = share !== undefined ? `rgba(${rgb}, ${strength})` : (own ?? landFill)
        context.fill()
      }
      context.beginPath()
      path(borders)
      context.strokeStyle = '#ffffff'
      context.lineWidth = 0.6
      context.stroke()
      const outlined = now.picked === null ? undefined : countries.find((country) => String(country.id) === now.picked)
      if (outlined !== undefined) {
        context.beginPath()
        path(outlined)
        context.strokeStyle = '#0b0b0b'
        context.lineWidth = 1.6
        context.stroke()
      }
      context.beginPath()
      path({ type: 'Sphere' })
      context.strokeStyle = '#c9c9c4'
      context.lineWidth = 1
      context.stroke()

      // Arcs along great circles, with dashes that travel from one end to the other.
      context.setLineDash([5, 5])
      context.lineDashOffset = -time / 60
      context.lineWidth = 1.4
      context.strokeStyle = `rgba(${rgb}, 0.9)`
      for (const arc of now.arcs) {
        context.beginPath()
        path({ type: 'LineString', coordinates: [arc.from, arc.to] })
        context.stroke()
      }
      context.setLineDash([])

      const centre: [number, number] = [-view.rotation[0], -view.rotation[1]]
      context.font = '600 12px ui-sans-serif, system-ui, sans-serif'
      context.textBaseline = 'middle'
      const dots: { x: number; y: number; radius: number; label: string }[] = []
      for (const mark of now.marks.slice(0, now.dots ?? now.marks.length)) {
        if (geoDistance(mark.point, centre) > 1.45) continue
        const spot = projection(mark.point)
        if (spot === null) continue
        const radius = now.scale === undefined ? 3 + 7 * Math.sqrt(Math.min(1, mark.share ?? 0.1)) : 3 + 5 * Math.sqrt(Math.min(1, (mark.share ?? 0) / Math.max(now.scale, 1e-9)))
        context.beginPath()
        context.arc(spot[0], spot[1], radius, 0, 2 * Math.PI)
        context.fillStyle = `rgba(${rgb}, 0.95)`
        context.fill()
        context.strokeStyle = '#ffffff'
        context.lineWidth = 1.5
        context.stroke()
        // A place just struck sends out rings.
        if (mark.pulse === true) {
          for (const offset of [0, 0.5]) {
            const phase = ((time / 1400 + offset) % 1 + 1) % 1
            context.beginPath()
            context.arc(spot[0], spot[1], radius + 4 + phase * 26, 0, 2 * Math.PI)
            context.strokeStyle = `rgba(${rgb}, ${0.85 * (1 - phase)})`
            context.lineWidth = 2.5 * (1 - phase) + 0.5
            context.stroke()
          }
        }
        dots.push({ x: spot[0], y: spot[1], radius: radius, label: mark.label })
      }
      // Warning signs: a triangle on the country, its words placed with the labels.
      const signed: { x: number; y: number; radius: number; label: string; small: boolean }[] = []
      for (const sign of now.signs) {
        if (geoDistance(sign.point, centre) > 1.4) continue
        const spot = projection(sign.point)
        if (spot === null) continue
        const half = 6
        context.beginPath()
        context.moveTo(spot[0], spot[1] - half - 1)
        context.lineTo(spot[0] + half, spot[1] + half - 1)
        context.lineTo(spot[0] - half, spot[1] + half - 1)
        context.closePath()
        context.fillStyle = sign.color
        context.fill()
        context.strokeStyle = '#ffffff'
        context.lineWidth = 1.5
        context.stroke()
        context.fillStyle = '#ffffff'
        context.fillRect(spot[0] - 0.75, spot[1] - 3, 1.5, 3.5)
        context.fillRect(spot[0] - 0.75, spot[1] + 1.5, 1.5, 1.5)
        signed.push({ x: spot[0], y: spot[1], radius: half, label: sign.label, small: true })
      }
      // Local news: small dots in the colour of good or bad news.
      const told: { x: number; y: number; radius: number; label: string; small: boolean }[] = []
      for (const item of now.news) {
        if (geoDistance(item.point, centre) > 1.4) continue
        const spot = projection(item.point)
        if (spot === null) continue
        context.beginPath()
        context.arc(spot[0], spot[1], 3.5, 0, 2 * Math.PI)
        context.fillStyle = item.color
        context.fill()
        context.strokeStyle = '#ffffff'
        context.lineWidth = 1.2
        context.stroke()
        told.push({ x: spot[0], y: spot[1], radius: 3.5, label: item.label, small: true })
      }
      // Labels after the dots, the first mark first: to the right of its dot, else left, below or above; a label with no free place is left out.
      const taken: { left: number; top: number; right: number; bottom: number }[] = [...dots, ...signed, ...told].map((dot) => ({ left: dot.x - dot.radius, top: dot.y - dot.radius, right: dot.x + dot.radius, bottom: dot.y + dot.radius }))
      for (const dot of [...dots.map((dot) => ({ ...dot, small: false })), ...signed, ...told]) {
        context.font = dot.small ? '500 11px ui-sans-serif, system-ui, sans-serif' : '600 12px ui-sans-serif, system-ui, sans-serif'
        const width = context.measureText(dot.label).width
        const reach = dot.radius + 4
        const places = [
          { x: dot.x + reach, y: dot.y },
          { x: dot.x - reach - width, y: dot.y },
          { x: dot.x - width / 2, y: dot.y + reach + 8 },
          { x: dot.x - width / 2, y: dot.y - reach - 8 },
        ]
        const free = places.find((place) => {
          const box = { left: place.x - 2, top: place.y - 8, right: place.x + width + 2, bottom: place.y + 8 }
          return box.left >= 0 && box.right <= size && !taken.some((other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)
        })
        if (free === undefined) continue
        taken.push({ left: free.x - 2, top: free.y - 8, right: free.x + width + 2, bottom: free.y + 8 })
        context.lineWidth = 3
        context.strokeStyle = '#ffffff'
        context.strokeText(dot.label, free.x, free.y)
        context.fillStyle = '#0b0b0b'
        context.fillText(dot.label, free.x, free.y)
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)

    const down = (event: PointerEvent): void => {
      state.current.dragging = true
      state.current.moved = false
      state.current.lastX = event.clientX
      state.current.lastY = event.clientY
      element.setPointerCapture(event.pointerId)
    }
    /** The country under a point of the canvas, if any, on the visible side of the globe. */
    const countryAt = (x: number, y: number): { id: string; name: string } | null => {
      const point = projection.invert?.([x, y])
      const view = state.current
      if (point === undefined || point === null || geoDistance(point, [-view.rotation[0], -view.rotation[1]]) > Math.PI / 2) return null
      const hit = countries.find((country) => geoContains(country, point))
      return hit === undefined || hit.id === undefined ? null : { id: String(hit.id), name: hit.properties.name }
    }
    let lastHover = 0
    const move = (event: PointerEvent): void => {
      const view = state.current
      if (!view.dragging) {
        const now = performance.now()
        if (input.current.onHover === undefined || now - lastHover < 60) return
        lastHover = now
        const box = element.getBoundingClientRect()
        const x = event.clientX - box.left
        const y = event.clientY - box.top
        const hit = countryAt(x, y)
        input.current.onHover(hit === null ? null : { ...hit, x: x, y: y })
        return
      }
      const dx = event.clientX - view.lastX
      const dy = event.clientY - view.lastY
      if (Math.abs(dx) + Math.abs(dy) > 2) view.moved = true
      view.lastX = event.clientX
      view.lastY = event.clientY
      target.current = null
      view.rotation = [view.rotation[0] + dx * 0.3, Math.max(-80, Math.min(80, view.rotation[1] - dy * 0.3))]
    }
    const up = (event: PointerEvent): void => {
      const view = state.current
      if (!view.dragging) return
      view.dragging = false
      view.restUntil = performance.now() + 4000
      if (view.moved) return
      const box = element.getBoundingClientRect()
      input.current.onPick?.(countryAt(event.clientX - box.left, event.clientY - box.top))
    }
    const leave = (): void => input.current.onHover?.(null)
    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    element.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', up)
      element.removeEventListener('pointerleave', leave)
    }
  }, [])

  return <canvas ref={canvas} className="aspect-square w-full cursor-grab touch-none select-none active:cursor-grabbing" role="img" aria-label="Globe" />
}
