import type { Land } from './land.ts'

export type Point = [longitude: number, latitude: number]
export type Rgb = [number, number, number]
/** Where the eye is: the point it looks at, and how much nearer than a globe that just fits. */
export type View = { at: Point; near: number }
/** The dead of a country in a year: `reach` is the radius of their ring, as a part of the globe's (tolls.ts). */
export type Ring = { at: Point; reach: number; /** How much of it is seen, from 0 to 1. */ seen: number }
export type Picture = {
  view: View; /** The middle of the globe in the window, and its radius at a nearness of one, in pixels. */ place: { x: number; y: number; radius: number }
  /** The colour of each country, by its ISO numeric code. */ colours: Map<string, Rgb>; rings: Ring[]
  /** Two states at war, or one that holds the other. */ arcs: { from: Point; to: Point; seen: number }[]
  /** Countries at war, within or with another, by code: their border is red. A country and the one that has taken it have a black one. */ fighting: string[]; held: string[]
  /** The town of the teller. */ town: { at: Point; name: string; seen: number } | null
  /** From 0 to 1: how far night has fallen on the page, once civilisation has ended. */ night: number
}
const radians = Math.PI / 180
const unit = ([lon, lat]: Point): [number, number, number] => { const flat = Math.cos(lat * radians); return [flat * Math.cos(lon * radians), flat * Math.sin(lon * radians), Math.sin(lat * radians)] }
const mix = (a: number, b: number, part: number): number => a + (b - a) * part
export const blend = ({ from, to, part }: { from: Rgb; to: Rgb; part: number }): Rgb => (part <= 0 ? from : part >= 1 ? to : [mix(from[0], to[0], part), mix(from[1], to[1], part), mix(from[2], to[2], part)])
export const rgbOf = (hex: string): Rgb => { const value = Number.parseInt(hex.slice(1), 16); return [(value >> 16) & 255, (value >> 8) & 255, value & 255] }
const css = ([r, g, b]: Rgb): string => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`

/** Day and night of the page: paper, sea, the net of the degrees, the borders and the rim. */
const day = { sea: rgbOf('#f4f4f0'), net: rgbOf('#e6e6e0'), border: rgbOf('#ffffff'), rim: rgbOf('#c9c9c2'), land: rgbOf('#e4e4de'), town: rgbOf('#141413'), halo: rgbOf('#ffffff') }
const dark = { sea: rgbOf('#1d1c1a'), net: rgbOf('#1d1c1a'), border: rgbOf('#0c0c0b'), rim: rgbOf('#34332f'), land: rgbOf('#0c0c0b'), town: rgbOf('#f4f2ea'), halo: rgbOf('#0c0c0b') }

/** The point halfway between two, or any part of the way, along the shortest line on the globe. */
export function along({ from, to, part }: { from: Point; to: Point; part: number }): Point {
  const a = unit(from), b = unit(to), angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))
  if (angle < 1e-6) return from
  const p = Math.sin((1 - part) * angle) / Math.sin(angle), q = Math.sin(part * angle) / Math.sin(angle), [x, y, z] = [0, 1, 2].map((k) => p * a[k] + q * b[k])
  return [Math.atan2(y, x) / radians, Math.atan2(z, Math.hypot(x, y)) / radians]
}
/** The angle between two points, in radians. */
export function apart({ from, to }: { from: Point; to: Point }): number { const a = unit(from), b = unit(to); return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) }

/** Draws the world on a canvas as large as the window. Every line of the map is turned once a frame; what lies behind the rim is drawn along it. */
export function painter({ context, land }: { context: CanvasRenderingContext2D; land: Land }): (picture: Picture) => void {
  const starts: number[] = [], counts: number[] = []
  let total = 0
  for (const arc of land.arcs) { starts.push(total); counts.push(arc.length / 2); total += arc.length / 2 }
  const globe = new Float32Array(3 * total), x = new Float32Array(total), y = new Float32Array(total), front = new Uint8Array(total)
  land.arcs.forEach((arc, k) => { for (let i = 0; i < arc.length / 2; i++) globe.set(unit([arc[2 * i] / 100, arc[2 * i + 1] / 100]), 3 * (starts[k] + i)) })
  const net = [...Array.from({ length: 12 }, (_, k) => Array.from({ length: 33 }, (_, i): Point => [30 * k, -80 + 5 * i])), ...Array.from({ length: 5 }, (_, k) => Array.from({ length: 73 }, (_, i): Point => [5 * i, -60 + 30 * k]))].map((line) => line.map(unit))

  return ({ view, place, colours, rings, arcs, fighting, held, town, night }) => {
    const { width, height } = context.canvas, ratio = context.getTransform().a, radius = place.radius * view.near, { x: cx, y: cy } = place
    const [lon, lat] = [view.at[0] * radians, view.at[1] * radians], [sl, cl, sp, cp] = [Math.sin(lon), Math.cos(lon), Math.sin(lat), Math.cos(lat)]
    const tone = (key: keyof typeof day): string => css(blend({ from: day[key], to: dark[key], part: night }))
    for (let k = 0; k < total; k++) {
      const a = globe[3 * k], b = globe[3 * k + 1], c = globe[3 * k + 2]
      let u = -sl * a + cl * b, v = -sp * cl * a - sp * sl * b + cp * c
      const near = cp * cl * a + cp * sl * b + sp * c > 0
      if (!near) { const out = Math.hypot(u, v) || 1; u /= out; v /= out }
      front[k] = near ? 1 : 0
      x[k] = cx + radius * u
      y[k] = cy - radius * v
    }
    const spot = (point: Point | [number, number, number]): { x: number; y: number; near: number } => {
      const [a, b, c] = point.length === 3 ? point : unit(point)
      return { x: cx + radius * (-sl * a + cl * b), y: cy - radius * (-sp * cl * a - sp * sl * b + cp * c), near: cp * cl * a + cp * sl * b + sp * c }
    }
    /** One ring of a country. Between two points behind the rim the line keeps to the rim. A ring wholly behind it is not drawn. */
    const ring = (lines: number[]): void => {
      let seen = false
      for (const at of lines) { const k = at < 0 ? ~at : at; for (let i = starts[k]; i < starts[k] + counts[k]; i++) if (front[i] === 1) { seen = true; break } if (seen) break }
      if (!seen) return
      let first = true, last = -1
      for (const at of lines) {
        const k = at < 0 ? ~at : at, from = starts[k], many = counts[k]
        for (let i = first ? 0 : 1; i < many; i++) {
          const p = at < 0 ? from + many - 1 - i : from + i
          if (first) { context.moveTo(x[p], y[p]); first = false }
          else if (front[p] === 0 && last >= 0 && front[last] === 0 && Math.hypot(x[p] - x[last], y[p] - y[last]) > 0.06 * radius) {
            const a = Math.atan2(y[last] - cy, x[last] - cx), b = Math.atan2(y[p] - cy, x[p] - cx), turn = ((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI
            context.arc(cx, cy, radius, a, a + turn, turn < 0)
          } else context.lineTo(x[p], y[p])
          last = p
        }
      }
      context.closePath()
    }
    const lineOf = (points: { x: number; y: number; near: number }[]): void => { let on = false; for (const point of points) { if (point.near <= 0) { on = false; continue } if (on) context.lineTo(point.x, point.y); else context.moveTo(point.x, point.y); on = true } }

    context.clearRect(0, 0, width / ratio, height / ratio)
    context.lineJoin = 'round'
    context.beginPath()
    context.arc(cx, cy, radius, 0, 2 * Math.PI)
    context.fillStyle = tone('sea')
    context.fill()
    if (night < 1) {
      context.beginPath()
      for (const line of net) lineOf(line.map(spot))
      context.strokeStyle = tone('net')
      context.lineWidth = 0.7
      context.stroke()
    }
    for (const { id, rings: own } of land.shapes) {
      context.beginPath()
      for (const lines of own) ring(lines)
      const fill = colours.get(id)
      context.fillStyle = fill === undefined ? tone('land') : css(fill)
      context.fill()
    }
    if (night < 1) {
      context.globalAlpha = 1 - night
      context.beginPath()
      for (const k of land.borders) { let on = false; for (let i = starts[k]; i < starts[k] + counts[k]; i++) { if (front[i] === 0) { on = false; continue } if (on) context.lineTo(x[i], y[i]); else context.moveTo(x[i], y[i]); on = true } }
      context.strokeStyle = tone('border')
      context.lineWidth = 0.9
      context.stroke()
      context.globalAlpha = 1
    }
    for (const [codes, stroke] of [[fighting, '#8f1f1a'], [held, '#161513']] as const) {
      if (codes.length === 0 || night >= 1) continue
      context.globalAlpha = 1 - night
      context.beginPath()
      for (const { id, rings: own } of land.shapes) if (codes.includes(id)) for (const lines of own) ring(lines)
      context.strokeStyle = stroke
      context.lineWidth = 1.5
      context.stroke()
      context.globalAlpha = 1
    }
    // The rim, and a little shade under it: a ball and no disc.
    const shade = context.createRadialGradient(cx - 0.18 * radius, cy - 0.2 * radius, 0.55 * radius, cx, cy, radius)
    shade.addColorStop(0, 'rgba(30,28,20,0)')
    shade.addColorStop(0.72, 'rgba(30,28,20,.02)')
    shade.addColorStop(1, 'rgba(30,28,20,.13)')
    context.beginPath()
    context.arc(cx, cy, radius, 0, 2 * Math.PI)
    context.fillStyle = shade
    context.fill()
    context.strokeStyle = tone('rim')
    context.lineWidth = 1
    context.stroke()

    for (const { from, to, seen } of arcs) {
      if (seen <= 0) continue
      context.beginPath()
      lineOf(Array.from({ length: 33 }, (_, k) => spot(along({ from: from, to: to, part: k / 32 }))))
      context.strokeStyle = `rgba(168,50,44,${0.9 * seen})`
      context.lineWidth = 1.8
      context.setLineDash([2, 5])
      context.lineCap = 'round'
      context.stroke()
      context.setLineDash([])
      context.lineCap = 'butt'
    }
    // The dead, the many under the few. A ring lies on the globe, and ends where the globe does.
    context.save()
    context.beginPath()
    context.arc(cx, cy, radius, 0, 2 * Math.PI)
    context.clip()
    for (const { at, reach, seen } of rings) {
      const { x: u, y: v, near } = spot(at)
      if (near <= 0 || seen <= 0) continue
      // Seen from nearer, a ring grows less than the land does, or it would cover it.
      const wide = Math.max(3, reach * place.radius * view.near ** 0.35)
      context.beginPath()
      context.ellipse(u, v, wide, wide * Math.max(0.25, Math.sqrt(near)), Math.atan2(v - cy, u - cx) + Math.PI / 2, 0, 2 * Math.PI)
      context.fillStyle = `rgba(168,50,44,${0.24 * seen})`
      context.fill()
      context.strokeStyle = `rgba(255,255,255,${0.75 * seen})`
      context.lineWidth = 3.6
      context.stroke()
      context.strokeStyle = `rgba(168,50,44,${seen})`
      context.lineWidth = 1.7
      context.stroke()
    }
    context.restore()
    if (town !== null && town.seen > 0) {
      const { x: u, y: v, near } = spot(town.at)
      if (near > 0.1) {
        context.globalAlpha = town.seen
        context.beginPath()
        context.arc(u, v, 4, 0, 2 * Math.PI)
        // By night a small light.
        context.fillStyle = '#ffffff'
        context.fill()
        context.strokeStyle = tone('town')
        context.lineWidth = 1.8
        context.stroke()
        context.font = '500 19px "CMU Serif", "Latin Modern Roman", Georgia, serif'
        context.textBaseline = 'middle'
        context.lineWidth = 4
        context.strokeStyle = tone('halo')
        context.strokeText(town.name, u + 11, v)
        context.fillStyle = tone('town')
        context.fillText(town.name, u + 11, v)
        context.globalAlpha = 1
      }
    }
  }
}
