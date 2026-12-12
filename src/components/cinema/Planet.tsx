import { useEffect, useRef } from 'react'
import { geoDistance, geoInterpolate, geoOrthographic, geoPath, geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { Point } from '../../atlas/format.ts'
import type { Motif } from '../../cinema/story.ts'
import type { Place } from '../../cinema/model.ts'

const earth = feature(world as unknown as Topology, world.objects.countries as unknown as GeometryCollection).features
const pi = Math.PI,
  tau = 2 * pi,
  rad = pi / 180
type Ctx = CanvasRenderingContext2D
type View = {
  center: Point
  tracked?: Place
  focus: Place
  links: Place[]
  tone: string
  motif: Motif
  delta: number
  year: number
  shades: Record<string, string>
  places: Record<string, Place>
}
function disc(c: Ctx, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function halo(c: Ctx, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function line(c: Ctx, pts: Point[], color: string, width = 1) {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
/** Draw an orthographic sphere directly from the equirectangular NASA image.
 * Cache the spherical lookup while the camera is stationary. */
function makeEarth(repaint: () => void) {
  const texture = new Image()
  let pixels: Uint8ClampedArray | undefined
  const surface = document.createElement('canvas'),
    out = surface.getContext('2d')!
  let stamp = ''
  texture.onload = () => {
    const base = document.createElement('canvas')
    base.width = texture.width
    base.height = texture.height
    const c = base.getContext('2d')!
    c.drawImage(texture, 0, 0)
    pixels = c.getImageData(0, 0, base.width, base.height).data
    repaint()
  }
  texture.src = '/earth-2016.jpg'
  return (c: Ctx, x: number, y: number, r: number, lon: number, lat: number, light: number, moving: boolean) => {
    if (!pixels) return false
    const n = Math.floor(moving ? 310 : Math.min(1260, Math.round(r / 40) * 124))
    const key = [lon, lat, n, light].join('|')
    if (stamp !== key) {
      stamp = key
      surface.width = n
      surface.height = n
      const img = out.createImageData(n, n),
        d = img.data
      const sin = Math.sin(lat * rad),
        cos = Math.cos(lat * rad),
        w = texture.width,
        h = texture.height
      const s = Math.cos(light),
        e = Math.sin(light)
      for (let j = 0; j < n; j++) {
        const v = 1 - (2 * (j + 0.5)) / n
        const a = Math.floor(((1 - Math.sqrt(1 - v * v)) * n) / 2)
        for (let i = a; i < n - a; i++) {
          const u = ((i + 0.5) * 2) / n - 1,
            z2 = 1 - u * u - v * v
          if (z2 < 0) continue
          const z = Math.sqrt(z2)
          const tx = Math.floor(((lon / 360 + 1.5 + Math.atan2(u, z * cos - v * sin) / tau) % 1) * w)
          const ty = Math.floor((0.5 - Math.asin(Math.max(-1, Math.min(1, v * cos + z * sin))) / pi) * h)
          const p = 4 * (Math.min(ty, h - 1) * w + tx),
            k = 4 * (j * n + i)
          const lum = pixels[p],
            g = pixels[p + 1],
            b = pixels[p + 2]
          const sun = Math.max(0, -0.8 * u * s + 0.56 * v + 0.38 * e * z)
          const air = Math.pow(1 - z, 3) * (0.36 + 0.9 * sun)
          const land = (0.84 + sun * 0.98) * (0.57 + 0.43 * z)
          const amber = Math.max(0, lum - 62) * 0.36
          d[k] = lum * land * 0.84 + amber + air * 85 + sun * 5
          d[k + 1] = g * land + air * 180 + sun * 21 + 5
          d[k + 2] = b * land * 1.04 + air * 230 + sun * 28 + 10
          d[k + 3] = 255
        }
      }
      out.putImageData(img, 0, 0)
    }
    c.drawImage(surface, x - r, y - r, r * 2, r * 2)
    return true
  }
}
function glyph(c: Ctx, m: Motif, color: string, t: number) {
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = color
  c.lineWidth = 1.6
  const stroke = (...points: Point[]) => line(c, points, color, 1.65)
  const ring = (x: number, y: number, w: number, h: number, angle = 0) => {
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, tau)
    c.stroke()
  }
  disc(c, 0, 0, 20, '#081622ed')
  ring(0, 0, 20, 20)
  switch (m) {
    case 'silicon':
      c.strokeRect(-7, -7, 14, 14)
      c.strokeRect(-3, -3, 6, 6)
      for (let i = 0; i < 4; i++) {
        for (const n of [-4, 0, 4]) stroke([n, 8], [n, 11])
        c.rotate(pi / 2)
      }
      break
    case 'care':
      stroke([-3, -10], [3, -10], [3, -3], [10, -3], [10, 3], [3, 3], [3, 10], [-3, 10], [-3, 3], [-10, 3], [-10, -3], [-3, -3], [-3, -10])
      break
    case 'grid':
      stroke([3, -12], [-7, 1], [0, 1], [-3, 11], [8, -2], [1, -2], [3, -12])
      break
    case 'storm':
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.arc(0, 0, 5 + i * 3, t + i * 0.7, t + i * 0.7 + 4)
        c.stroke()
      }
      break
    case 'tide':
      for (const v of [-5, 1, 7]) {
        c.beginPath()
        c.moveTo(-11, v)
        c.bezierCurveTo(-3, v - 8, 3, v + 8, 11, v)
        c.stroke()
      }
      break
    case 'harvest':
      stroke([0, 11], [0, -9])
      for (const x of [-4, 4]) for (const y of [-6, 0, 6]) ring(x, y, 2, 4.2, -x / 5)
      break
    case 'money':
      stroke([-10, 8], [-10, 2], [-6, 2], [-6, 8])
      stroke([-2, 8], [-2, -3], [2, -3], [2, 8])
      stroke([6, 8], [6, -9], [10, -9], [10, 8])
      break
    case 'industry':
      stroke([-10, 8], [-10, -2], [-3, -6], [-3, -2], [4, -6], [4, -2], [6, -10], [9, -10], [10, 8], [-10, 8])
      stroke([-6, 3], [5, 3])
      break
    case 'pact':
      ring(-4, 0, 7, 7)
      ring(4, 0, 7, 7)
      break
    case 'fracture':
      stroke([-8, -9], [-2, -9], [2, -2], [-3, 2], [0, 9], [-8, 9])
      stroke([3, -9], [9, -9], [9, 9], [5, 9], [2, 3], [6, -2], [3, -9])
      break
    case 'port':
      stroke([-11, 0], [11, 0], [7, 7], [-7, 7], [-11, 0])
      stroke([-5, -1], [-5, -6], [4, -6], [4, -1])
      stroke([0, -6], [0, -10])
      break
    case 'orbit':
      ring(0, 0, 11, 4, t * 0.3)
      ring(0, 0, 11, 4, t * 0.3 + pi / 2)
      disc(c, 0, 0, 2, color)
  }
  c.restore()
}
export default function Planet({ view, onPick }: { view: View; onPick: (iso: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const latest = useRef({ view, onPick })
  useEffect(() => {
    latest.current = { view, onPick }
  }, [view, onPick])
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let dirty = true,
      visible = true,
      frameId = 0,
      time = 0,
      last = 0,
      previous: View | undefined
    let w = 0,
      h = 0,
      r = 0,
      x = 0,
      y = 0,
      dpr = 1
    let [lon, lat] = latest.current.view.center,
      aimX = lon,
      aimY = lat
    let dragging = false,
      origin: Point = [0, 0],
      start: Point = [0, 0],
      began = 0
    const sphere = makeEarth(() => {
      dirty = true
    })
    const projection = geoOrthographic().clipAngle(89.95).precision(0.6)
    const path = geoPath(projection, ctx)
    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      x = w * 0.5
      y = h * 0.5
      r = Math.min(w * 0.444, h * 0.454)
      dirty = true
    }
    const obs = new ResizeObserver(resize)
    obs.observe(canvas)
    resize()
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting
      dirty = true
    })
    io.observe(canvas)
    const down = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId)
      dragging = true
      origin = [e.clientX, e.clientY]
      start = [lon, lat]
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      aimX = start[0] - ((e.clientX - origin[0]) * 65) / r
      aimY = Math.min(80, Math.max(-80, start[1] + ((e.clientY - origin[1]) * 65) / r))
      dirty = true
    }
    const up = (e: PointerEvent) => {
      dragging = false
      if (Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) > 5) return
      const { left, top } = canvas.getBoundingClientRect()
      const p: Point = [e.clientX - left, e.clientY - top]
      if (Math.hypot(p[0] - x, p[1] - y) > r) return
      const point = projection.invert!(p)
      if (!point) return
      const place = earth.find((f) => geoContains(f, point))
      const iso = place?.id && Object.values(latest.current.view.places).find((v) => v.numeric === String(place.id))?.iso
      if (iso) latest.current.onPick(iso)
    }
    const cancel = () => {
      dragging = false
    }
    canvas.onpointerdown = down
    canvas.onpointerup = up
    canvas.onpointermove = move
    canvas.onpointercancel = cancel
    const base = document.createElement('canvas')
    let previousBase = ''
    function draw(now: number) {
      frameId = requestAnimationFrame(draw)
      if (!visible || !w || !h || document.hidden) return
      const v = latest.current.view
      if (v !== previous) {
        if (v.focus.iso !== previous?.focus.iso || v.year !== previous?.year || previous?.center !== v.center) {
          aimX = v.center[0]
          aimY = v.center[1]
          began = time
        }
        previous = v
        dirty = true
      }
      if (!dirty && (motion.matches || now - last < 32)) return
      const dt = Math.min(0.09, (now - last) / 1000)
      last = now
      time += dt
      const dx = ((((aimX - lon + 540) % 360) + 360) % 360) - 180,
        dy = aimY - lat
      const moving = !motion.matches && (Math.abs(dx) > 0.09 || Math.abs(dy) > 0.09)
      const f = moving ? 1 - Math.exp(-dt * (dragging ? 22 : 4)) : 1
      lon = moving ? lon + dx * f : aimX
      lat = moving ? lat + dy * f : aimY
      const phase = motion.matches ? 3 : time - began,
        t = motion.matches ? 2 : time
      const radius = r * (1 - 0.042 * Math.exp(-phase * 1.1))
      projection.rotate([-lon, -lat, 0]).translate([x, y]).scale(radius)
      const key = [lon, lat, radius.toFixed(1), v.year, w, h].join()
      if (key !== previousBase || dirty) {
        previousBase = key
        dirty = false
        ctx.clearRect(0, 0, w, h)
        halo(ctx, x, y, radius * 1.26, '#1b7b9ba0')
        ctx.save()
        ctx.shadowColor = '#69d9ff'
        ctx.shadowBlur = 15
        disc(ctx, x, y, radius, '#091c2c')
        ctx.restore()
        const texture = sphere(ctx, x, y, radius, lon, lat, (v.year - 2026) * 0.41, moving)
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, tau)
        ctx.clip()
        ctx.lineWidth = 0.55
        for (const shape of earth) {
          const tint = v.shades[String(shape.id)]
          ctx.beginPath()
          path(shape)
          if (!texture) {
            ctx.fillStyle = '#28475a'
            ctx.fill()
          }
          if (tint) {
            ctx.fillStyle = tint
            ctx.fill()
          }
          ctx.strokeStyle = tint ? '#aff7ff9a' : '#a3d8e342'
          ctx.stroke()
        }
        ctx.restore()
        ctx.beginPath()
        ctx.arc(x, y, radius, 0, tau)
        ctx.strokeStyle = '#92dcff8c'
        ctx.lineWidth = 1
        ctx.stroke()
        base.width = canvas.width
        base.height = canvas.height
        base.getContext('2d')!.drawImage(canvas, 0, 0)
      } else {
        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(base, 0, 0, w, h)
      }
      const center: Point = [lon, lat]
      const anchor = v.focus.point
      if (!anchor) return
      const color = v.tone
      const shown = (pt: Point) => geoDistance(center, pt) < 1.5
      const labels: { pos: Point; name: string; main: boolean }[] = []
      if (v.tracked?.point && shown(v.tracked.point)) {
        const pos = projection(v.tracked.point)!
        const [u, j] = pos
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(u, j, 8 + Math.sin(t * 3) * 1.5, 0, tau)
        ctx.stroke()
        disc(ctx, u, j, 3, '#ffffff')
        labels.push({ pos, name: v.tracked.name, main: true })
      }
      if (v.year !== 2026) {
        if (shown(anchor)) labels.push({ pos: projection(anchor)!, name: v.focus.name, main: true })
        for (const [index, b] of v.links.entries()) {
          if (!b.point || b.iso === v.focus.iso) continue
          const interp = geoInterpolate(anchor, b.point)
          const distance = geoDistance(anchor, b.point)
          const p = (u: number): Point | undefined => {
            const pt = interp(u),
              angle = geoDistance(center, pt),
              height = 0.11 * Math.sin(pi * u) * Math.min(1, distance)
            if (angle > pi / 2 + Math.acos(1 / (1 + height))) return
            const [a, b] = projection(pt)!
            return [a + (a - x) * height, b + (b - y) * height]
          }
          const coords: Point[] = []
          for (let i = 0; i <= 56; i++) {
            const q = p(i / 56)
            if (q) coords.push(q)
            else if (coords.length) {
              line(ctx, coords, color + '73')
              coords.length = 0
            }
          }
          if (coords.length) line(ctx, coords, color + '88', index < 3 ? 1.5 : 1)
          const fraction = (t * 0.35 + index * 0.17) % 1
          const loss = Math.min(1, Math.abs(v.delta) / 100)
          const blocked = v.delta < 0 && fraction > 1 - loss
          ctx.save()
          if (blocked) ctx.globalAlpha = 0.1
          if (v.delta > 0) {
            const q = p((fraction + 0.5) % 1)
            if (q) disc(ctx, ...q, 1.3 + loss * 1.6, color)
          }
          for (let j = 0; j <= 7; j++) {
            const pt = p((fraction - j * 0.008 + 1) % 1)
            if (!pt) continue
            if (!j) halo(ctx, ...pt, 9, color + 'ae')
            disc(ctx, ...pt, Math.max(0.5, 2.1 - 0.22 * j), j ? color : '#ffffff')
          }
          ctx.restore()
          if (shown(b.point) && b !== v.tracked) {
            const pos = projection(b.point)!
            halo(ctx, ...pos, 12, color + 'a0')
            disc(ctx, ...pos, 2.5, color)
            labels.push({ pos, name: b.name, main: false })
          }
        }
        if (shown(anchor)) {
          const [a, b] = projection(anchor)!
          ctx.save()
          ctx.translate(a, b)
          for (let i = 0; i < 3; i++) {
            const progress = (t * 0.32 + i / 3) % 1
            ctx.globalAlpha = (1 - progress) * 0.75
            const edge = 19 + progress * radius * 0.32
            ctx.beginPath()
            ctx.arc(0, 0, edge, 0, tau)
            ctx.strokeStyle = color
            ctx.lineWidth = 1.35
            ctx.stroke()
          }
          ctx.globalAlpha = 1
          halo(ctx, 0, 0, 52, color + '7a')
          if (v.motif === 'storm' || v.motif === 'tide' || v.motif === 'fracture' || v.motif === 'harvest') {
            for (let i = 0; i < 46; i++) {
              const q = (i * 0.349 + t * 0.23) % 1
              const angle = i * 2.39996 + (v.motif === 'storm' ? q * 7 : 0)
              const extent = radius * 0.35 * (v.delta < 0 ? 1 - q : q)
              disc(ctx, Math.cos(angle) * extent, Math.sin(angle) * extent, 1.1, color + 'b5')
            }
          }
          glyph(ctx, v.motif, color, t)
          ctx.restore()
        }
      }
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const occupied: number[][] = []
      for (const {
        pos: [a, b],
        name,
        main,
      } of labels) {
        const font = main ? 13 : 11
        ctx.font = (main ? '650 ' : '500 ') + font + 'px system-ui'
        const width = ctx.measureText(name).width + 16
        const left = Math.max(1, Math.min(w - width - 1, a - width / 2))
        const top = b + (main ? 26 : 7)
        if (
          top > h - 22 ||
          (!main &&
            (occupied.length >= (w < 480 ? 4 : 6) ||
              occupied.some(([x1, y1, x2, y2]) => x1 < left + width && left < x2 && y1 < top + 23 && top < y2)))
        )
          continue
        occupied.push([left - 4, main ? top - 47 : top, left + width + 4, top + 24])
        ctx.fillStyle = main ? '#06131aee' : '#06121aca'
        ctx.beginPath()
        ctx.roundRect(left, top, width, 22, 4)
        ctx.fill()
        ctx.fillStyle = main ? color : '#e4f0f3'
        ctx.fillText(name, left + width / 2, top + 11)
      }
    }
    frameId = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frameId)
      obs.disconnect()
      io.disconnect()
      canvas.onpointerdown = canvas.onpointermove = canvas.onpointercancel = canvas.onpointerup = null
    }
  }, [])
  return (
    <canvas
      className="earth-film"
      ref={ref}
      aria-label={'Earth · ' + view.focus.name + ' · ' + view.year + '. Drag to rotate or choose a country below.'}
    />
  )
}
