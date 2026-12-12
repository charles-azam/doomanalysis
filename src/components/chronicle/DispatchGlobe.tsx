import { shade } from '../../chronicle/bands.ts'
import { useEffect, useRef } from 'react'
import { geoContains, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'
import type { Edition, EventLine } from '../../chronicle/story.ts'
import type { Point } from '../../atlas/format.ts'

const topology = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const countries = feature(topology, topology.objects.countries).features
const mapped = new Set(countries.map((country) => String(country.id)))
const grid = geoGraticule10()
const sphere = { type: 'Sphere' } as const
const missing = '#e1e2db'
type Box = { x: number; y: number; w: number; h: number; iso: string }
type Props = {
  locations: Edition['locations']
  frame: EventLine[]
  lead: EventLine
  estimates: Record<string, number | null>
  onPick: (iso: string) => void
}

export function DispatchGlobe({ locations, frame, lead, estimates, onPick }: Props) {
  const node = useRef<HTMLCanvasElement>(null)
  const center = useRef<Point>([15, 20])
  const pick = useRef(onPick)
  useEffect(() => {
    pick.current = onPick
  }, [onPick])
  useEffect(() => {
    const canvas = node.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const globe = geoOrthographic().clipAngle(90).precision(0.45)
    const path = geoPath(globe, ctx)
    const visible = (p: Point) => geoDistance(center.current, p) < Math.PI / 2
    const places = Object.values(locations)
    const index = new Map(places.filter((p) => p.numeric).map((p) => [p.numeric, p.iso]))
    const islands = places.filter((p) => p.point && (!p.numeric || !mapped.has(p.numeric)))
    const at = (iso: string) => locations[iso].point!
    const entries = [lead, ...frame.filter((item) => item.id !== lead.id)]
    const markers = [...new Set(entries.flatMap((item) => [item.origin, item.other]).filter(Boolean))]
    const routes = entries
      .filter((item) => item.other)
      .map((item) => {
        const from = at(item.origin),
          to = at(item.other)
        const line: GeoJSON.LineString = { type: 'LineString', coordinates: [from, to] }
        return { line, along: geoInterpolate(from, to), active: item === lead }
      })
    const destination = lead.other ? geoInterpolate(at(lead.origin), at(lead.other))(0.5) : at(lead.origin)
    const travel = geoInterpolate(center.current, destination)
    const started = performance.now()
    const labels: Box[] = []
    const dots: Box[] = []
    let side = 0,
      raf = 0,
      manuallyRotated = false

    const disk = (p: Point, r: number, fill: string, stroke: string, width: number) => {
      if (!visible(p)) return
      const [x, y] = globe(p)!
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke()
    }

    // Give the lead headline first choice. Reserve all dots before placing any labels.
    const drawLabel = (iso: string, text: string, primary: boolean, caption: boolean) => {
      const p = at(iso)
      if (!visible(p)) return
      const [cx, cy] = globe(p)!
      const size = side < 400 ? 10 : side < 480 ? 11 : 12
      const lineHeight = size + 3
      ctx.font = (primary ? '700' : caption ? '600' : '500') + ' ' + size + 'px system-ui, sans-serif'
      const width = (s: string) => ctx.measureText(s).width
      const lines = [text]
      if (width(text) > side * 0.46) {
        const words = text.split(' ')
        const breaks = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
        const halves = breaks.sort((a, b) => Math.max(...a.map(width)) - Math.max(...b.map(width)))[0]
        if (halves) lines.splice(0, 1, ...halves)
      }
      const w = Math.ceil(Math.max(...lines.map(width))) + 6,
        h = lineHeight * lines.length + 2
      const middle = Math.max(2, Math.min(side - 2 - w, cx - w / 2))
      const options = [
        [cx + 7, cy - h / 2],
        [cx - 7 - w, cy - h / 2],
        [middle, cy - h - 7],
        [middle, cy + 7],
        [cx + 5, cy - h - 5],
        [cx - 5 - w, cy - h - 5],
        [cx + 5, cy + 5],
        [cx - 5 - w, cy + 5],
      ]
      if (primary && !caption) {
        for (let offset = 14; offset < side; offset += 10) options.push([middle, cy - h - offset], [middle, cy + offset])
      }
      const free = options.find(
        ([x, y]) =>
          x >= 1 &&
          y >= 1 &&
          x + w <= side - 1 &&
          y + h <= side - 1 &&
          ![...dots, ...labels].some((b) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y),
      )
      if (!free) return
      const [x, y] = free
      labels.push({ x, y, w, h, iso })
      if (primary && !caption && (y > cy + 8 || y + h < cy - 8)) {
        ctx.beginPath()
        ctx.moveTo(cx, cy + (y > cy ? 6 : -6))
        ctx.lineTo(cx, y > cy ? y : y + h)
        ctx.lineWidth = 1
        ctx.strokeStyle = '#132829'
        ctx.stroke()
      }
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3.5
      ctx.strokeStyle = '#fffffff2'
      ctx.fillStyle = primary ? '#080b0c' : '#152022'
      lines.forEach((s, i) => {
        const baseline = y + 1 + (i + 0.5) * lineHeight
        ctx.strokeText(s, x + w / 2, baseline)
        ctx.fillText(s, x + w / 2, baseline)
      })
    }

    const draw = (now: number) => {
      const t = manuallyRotated || motion.matches ? 1 : Math.min(1, Math.max(0, (now - started) / 1700))
      const ease = Math.min(1, t * 2)
      if (!manuallyRotated) center.current = travel(ease * ease * (3 - 2 * ease))
      globe.rotate([-center.current[0], -center.current[1]])
      ctx.clearRect(0, 0, side, side)
      ctx.beginPath()
      path(sphere)
      const sea = ctx.createRadialGradient(side * 0.41, side * 0.33, side * 0.11, side * 0.5, side * 0.5, side * 0.5)
      sea.addColorStop(0, '#fcfcfa')
      sea.addColorStop(0.9, '#f5f7f5')
      sea.addColorStop(1, '#eaece9')
      ctx.fillStyle = sea
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.beginPath()
      path(grid)
      ctx.strokeStyle = '#dfe6e2'
      ctx.lineWidth = 0.55
      ctx.stroke()
      for (const country of countries) {
        const iso = index.get(String(country.id))
        ctx.beginPath()
        path(country)
        ctx.fillStyle = iso ? shade(estimates[iso]) : missing
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 0.62
        ctx.stroke()
      }
      for (const island of islands) disk(island.point!, 2.35, shade(estimates[island.iso]), '#fff', 0.8)
      for (const { line, along, active } of routes) {
        ctx.beginPath()
        path(line)
        ctx.strokeStyle = '#ffffffaf'
        ctx.lineWidth = active ? 3 : 2
        ctx.stroke()
        ctx.setLineDash(active ? [6, 4] : [4, 4])
        ctx.lineDashOffset = -t * 35
        ctx.lineWidth = active ? 1.8 : 1.2
        ctx.strokeStyle = active ? '#131a21' : '#3e4d59c4'
        ctx.stroke()
        ctx.setLineDash([])
        if (t < 1) disk(along(Math.max(0, (t - 0.34) / 0.66)), active ? 3.5 : 2.6, '#151c25', '#fff', 1.25)
      }
      dots.length = 0
      for (const iso of markers) {
        const p = at(iso)
        if (!visible(p)) continue
        const main = iso === lead.origin || iso === lead.other
        const radius = main ? 5 : 3.6
        if (main && t < 1) disk(p, radius + 17 * t, 'transparent', 'rgba(20,25,32,' + 0.75 * (1 - t) + ')', 1.6)
        disk(p, radius, main ? '#0c1012' : '#505771', '#fff', 1.5)
        const [x, y] = globe(p)!
        dots.push({ iso, x: x - radius - 1, y: y - radius - 1, w: 2 * radius + 2, h: 2 * radius + 2 })
      }
      ctx.restore()
      ctx.beginPath()
      path(sphere)
      ctx.lineWidth = 0.9
      ctx.strokeStyle = '#c9d0ce'
      ctx.stroke()
      labels.length = 0
      if (t >= 0.5) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, (t - 0.5) * 6)
        for (const entry of entries) drawLabel(entry.origin, entry.headline, entry === lead, false)
        for (const entry of entries) if (entry.other) drawLabel(entry.other, locations[entry.other].name, entry === lead, true)
        ctx.restore()
      }
      if (t < 1) raf = requestAnimationFrame(draw)
    }

    const refresh = () => {
      cancelAnimationFrame(raf)
      draw(performance.now())
    }
    const resize = () => {
      side = canvas.clientWidth
      if (!side) return
      const pixels = Math.round(side * Math.min(window.devicePixelRatio || 1, 3))
      canvas.width = canvas.height = pixels
      ctx.setTransform(pixels / side, 0, 0, pixels / side, 0, 0)
      globe.translate([side / 2, side / 2]).scale(side * 0.49)
      refresh()
    }

    const hit = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      const x = event.clientX - box.left,
        y = event.clientY - box.top
      const label = labels.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
      if (label) return label.iso
      let nearest = '',
        distance = event.pointerType === 'touch' ? 12 : 7
      for (const b of dots) {
        const d = Math.hypot(x - b.x - b.w / 2, y - b.y - b.h / 2)
        if (d < distance) {
          nearest = b.iso
          distance = d
        }
      }
      if (nearest) return nearest
      if (Math.hypot(x - side / 2, y - side / 2) > side * 0.49) return
      for (const island of islands) {
        if (!visible(island.point!)) continue
        const [cx, cy] = globe(island.point!)!
        if (Math.hypot(x - cx, y - cy) <= 3.5) return island.iso
      }
      const point = globe.invert?.([x, y])
      if (!point) return
      const country = countries.find((c) => c.id && geoContains(c, point))
      return country && index.get(String(country.id))
    }
    let drag: { id: number; x: number; y: number; start: Point; moved: boolean } | undefined
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: center.current, moved: false }
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!e.isPrimary) return
      if (drag) {
        const x = e.clientX - drag.x,
          y = e.clientY - drag.y
        if (!drag.moved && Math.hypot(x, y) < 4) return
        drag.moved = true
        manuallyRotated = true
        center.current = [drag.start[0] - (x * 155) / side, Math.max(-89, Math.min(89, drag.start[1] + (y * 155) / side))]
        canvas.style.cursor = 'grabbing'
        canvas.title = ''
        refresh()
        return
      }
      const iso = hit(e)
      canvas.style.cursor = iso ? 'pointer' : 'grab'
      canvas.title = iso
        ? locations[iso].name + ' · P(doom) by 2050 · ' + (estimates[iso] == null ? 'No estimate' : estimates[iso] + '% · Astra judgment')
        : ''
    }
    const release = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return
      const iso = !drag.moved && e.type === 'pointerup' ? hit(e) : undefined
      drag = undefined
      canvas.style.cursor = 'grab'
      if (iso) pick.current(iso)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    motion.addEventListener('change', refresh)
    canvas.title = ''
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)
    resize()
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      motion.removeEventListener('change', refresh)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', release)
      canvas.removeEventListener('pointercancel', release)
    }
  }, [locations, frame, lead, estimates])

  return (
    <canvas
      ref={node}
      className="dispatch-globe"
      role="img"
      width={540}
      height={540}
      style={{ touchAction: 'pan-y pinch-zoom', height: 'auto', cursor: 'grab' }}
      aria-label={
        'National P(doom) estimates by 2050 and fictional events in ' +
        lead.year +
        '. ' +
        frame
          .map((item) =>
            [item.origin, item.other]
              .filter(Boolean)
              .map((iso) => locations[iso].name)
              .join(' to '),
          )
          .join(', ')
      }
    />
  )
}
