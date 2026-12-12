import { useEffect, useRef } from 'react'
import { geoDistance, geoGraticule, geoInterpolate, geoOrthographic, geoPath, geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json'
import type { Edition, EventLine } from '../../chronicle/story.ts'
import type { Point } from '../../atlas/format.ts'
const topology = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const countries = feature(topology, topology.objects.countries).features
const grid = geoGraticule().step([20, 15])()
type Props = {
  national: Record<string, string>
  locations: Edition['locations']
  frame: EventLine[]
  lead: EventLine
  onPick: (iso: string) => void
}
export function Planet({ national, locations, frame, lead, onPick }: Props) {
  const node = useRef<HTMLCanvasElement>(null)
  const center = useRef<Point>([15, 20])
  const pick = useRef(onPick)
  useEffect(() => {
    pick.current = onPick
  }, [onPick])
  useEffect(() => {
    const el = node.current,
      ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const start = center.current
    const at = (iso: string) => locations[iso].point!
    const end = lead.other ? geoInterpolate(at(lead.origin), at(lead.other))(0.5) : at(lead.origin)
    const travel = geoInterpolate(start, end)
    const globe = geoOrthographic().clipAngle(90).precision(0.5).scale(224).translate([250, 250])
    const path = geoPath(globe, ctx)
    const visible = (p: Point) => geoDistance(center.current, p) < Math.PI / 2
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const sides = new Map(frame.flatMap((l) => [l.origin, l.other].filter(Boolean).map((iso) => [locations[iso].numeric, l] as const)))
    const points = [...new Set(frame.flatMap((l) => [l.origin, l.other]).filter(Boolean))]
    const focus = new Set([locations[lead.origin].numeric, locations[lead.other]?.numeric].filter(Boolean))
    const marker = (p: Point, r: number, fill: string) => {
      if (!visible(p)) return
      const [x, y] = globe(p)!
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
    }
    const t0 = performance.now()
    // Keep the labels attached to the lead route as it rotates into view.
    const labels = new Map<string, { x: number; y: number; w: number; h: number }>()
    const label = (iso: string, above: boolean) => {
      const p = at(iso)
      if (!visible(p)) return
      const [x, y] = globe(p)!
      const font = el.clientWidth < 300 ? 21 : 14
      const w = font * 3,
        h = font * 1.6
      const cx = Math.min(496 - w / 2, Math.max(w / 2 + 4, x))
      const cy = Math.min(496 - h / 2, Math.max(h / 2 + 4, y + (above ? -1 : 1) * (18 + h / 2)))
      labels.set(iso, { x: cx, y: cy, w, h })
      ctx.beginPath()
      ctx.moveTo(x, y + (above ? -7 : 7))
      ctx.lineTo(cx, cy)
      ctx.strokeStyle = '#ffcd90'
      ctx.lineWidth = 1.3
      ctx.stroke()
      ctx.fillStyle = '#ffcd90'
      ctx.beginPath()
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 4)
      ctx.fill()
      ctx.fillStyle = '#0c222b'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold ' + font + 'px system-ui, sans-serif'
      ctx.fillText(iso, cx, cy + 0.5)
    }
    let raf = 0
    const draw = (now: number) => {
      const progress = reduce ? 1 : Math.min(1, Math.max(0, (now - t0) / 1650))
      const q = Math.min(1, progress * 1.85)
      const here = travel(q * q * (3 - 2 * q))
      center.current = here
      globe.rotate([-here[0], -here[1]])
      ctx.clearRect(0, 0, 500, 500)
      const ocean = ctx.createRadialGradient(164, 104, 4, 272, 259, 259)
      ocean.addColorStop(0, '#1b4754')
      ocean.addColorStop(1, '#0a1e2b')
      ctx.beginPath()
      path({ type: 'Sphere' })
      ctx.fillStyle = ocean
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.beginPath()
      path(grid)
      ctx.strokeStyle = '#6999a93d'
      ctx.lineWidth = 0.85
      ctx.stroke()
      for (const c of countries) {
        const id = String(c.id)
        ctx.beginPath()
        path(c)
        ctx.fillStyle = focus.has(id) ? '#dc8452' : sides.has(id) ? '#59b5ae' : '#38666b'
        ctx.fill()
        ctx.strokeStyle = '#132e37'
        ctx.lineWidth = 0.83
        ctx.stroke()
      }
      const shade = ctx.createRadialGradient(213, 190, 84, 250, 250, 224)
      shade.addColorStop(0, '#07233000')
      shade.addColorStop(0.85, '#02091e52')
      shade.addColorStop(1, '#0c1826bc')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, 500, 500)
      for (const l of [...frame.filter((item) => item !== lead), lead]) {
        const from = at(l.origin)
        if (l.other) {
          const to = at(l.other)
          const line: GeoJSON.LineString = { type: 'LineString', coordinates: [from, to] }
          ctx.beginPath()
          path(line)
          ctx.lineWidth = l === lead ? 2.4 : 1.4
          ctx.strokeStyle = l === lead ? '#ffcd90' : '#75d9cfb8'
          ctx.stroke()
          const m = geoInterpolate(from, to)(Math.max(0, (progress - 0.36) / 0.64))
          if (progress < 1) marker(m, 3.8, '#fffff0')
        }
        for (const iso of [l.origin, l.other].filter(Boolean)) {
          const p = at(iso)
          if (l === lead) {
            const r = progress === 1 ? 10 : 7 + progress * 17
            marker(p, r, 'rgba(255,174,88,' + (progress === 1 ? 0.2 : (1 - progress) * 0.5) + ')')
          }
          marker(p, l === lead ? 6 : 4.7, '#102b32')
          marker(p, l === lead ? 4.7 : 3.3, l === lead ? '#ffdb98' : '#9df4e2')
        }
      }
      ctx.restore()
      ctx.beginPath()
      path({ type: 'Sphere' })
      ctx.strokeStyle = '#8cc6ca99'
      ctx.lineWidth = 1.6
      ctx.stroke()
      labels.clear()
      if (progress > 0.52) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, (progress - 0.52) * 5)
        const above = !lead.other || globe(at(lead.origin))![1] <= globe(at(lead.other))![1]
        label(lead.origin, above)
        if (lead.other) label(lead.other, !above)
        ctx.restore()
      }
      if (progress < 1) raf = requestAnimationFrame(draw)
    }
    const size = () => {
      const pixels = Math.ceil(Math.max(1, el.clientWidth) * Math.min(devicePixelRatio, 2.5))
      el.width = el.height = pixels
      ctx.setTransform(pixels / 500, 0, 0, pixels / 500, 0, 0)
      cancelAnimationFrame(raf)
      draw(performance.now())
    }
    const hit = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect()
      const x = ((e.clientX - rect.left) * 500) / rect.width,
        y = ((e.clientY - rect.top) * 500) / rect.height
      for (const [iso, rect] of labels) if (Math.abs(x - rect.x) <= rect.w / 2 && Math.abs(y - rect.y) <= rect.h / 2) return iso
      if (Math.hypot(x - 250, y - 250) > 226) return
      let nearest = '',
        distance = 15
      for (const iso of points) {
        const p = at(iso)
        if (!visible(p)) continue
        const point = globe(p)!
        const d = Math.hypot(point[0] - x, point[1] - y)
        if (d < distance) {
          nearest = iso
          distance = d
        }
      }
      if (nearest) return nearest
      const target = globe.invert?.([x, y])
      if (!target) return
      const land = countries.find((c) => c.id && geoContains(c, target))
      if (land) return Object.values(locations).find((p) => p.numeric === String(land.id))?.iso
    }
    const click = (e: MouseEvent) => {
      const iso = hit(e)
      if (iso) pick.current(iso)
    }
    const move = (e: MouseEvent) => {
      const iso = hit(e)
      el.title = iso ? locations[iso].name + ' · P(doom) by 2050 · ' + national[iso] + ' · Astra judgment' : ''
      el.style.cursor = iso ? 'pointer' : 'default'
    }
    const observer = new ResizeObserver(size)
    observer.observe(el)
    el.addEventListener('click', click)
    el.addEventListener('mousemove', move)
    size()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
      el.removeEventListener('click', click)
      el.removeEventListener('mousemove', move)
    }
  }, [frame, lead, locations, national])
  return (
    <canvas
      className="sphere"
      ref={node}
      role="img"
      aria-label={
        'Story locations · ' +
        frame
          .map((l) =>
            [l.origin, l.other]
              .filter(Boolean)
              .map((iso) => locations[iso].name)
              .join(' to '),
          )
          .join(', ')
      }
    />
  )
}
