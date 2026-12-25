import { useEffect, useRef } from 'react'
import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { Feature, FeatureCollection, Geometry, MultiLineString } from 'geojson'
import type { GeometryCollection, Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'
import type { WorldMark } from '../model/world.ts'

/** A place marked on the globe: a country (its ISO numeric code, shaded when the map has it) and a dot at `point`. */
export type GlobeMark = WorldMark & {
  /** A second, quieter line under the label. Only drawn with `wrap`. */ note?: string
  /** Drawn as an open ring of this radius, as a part of the globe's, in place of a dot. */ reach?: number
  /** A small black circle, for what hurt nobody. */ quiet?: boolean
}
export type GlobeArc = { from: [number, number]; to: [number, number] }
/** A small warning triangle on a country, with a few words on why it is unlivable. */
export type GlobeSign = { point: [number, number]; label: string; color: string; /** Half its width in pixels, where it differs from the others. */ half?: number }
/** What is said of the country under the pointer, beside it. */
export type GlobeTip = { text: string; note: string; color: string }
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
const bookFace = { small: '500 13px "CMU Serif", "Latin Modern Roman", Georgia, serif', large: '700 14px "CMU Serif", "Latin Modern Roman", Georgia, serif' }

type Box = { left: number; top: number; right: number; bottom: number }
const lineHeight = 16
/** A text in as few lines of at most `wide` pixels as it needs. */
function linesOf({ context, text, wide }: { context: CanvasRenderingContext2D; text: string; wide: number }): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last !== undefined && context.measureText(`${last} ${word}`).width <= wide) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}
/** Writes the label of a mark beside its dot, wholly on the disc and clear of what is already there; without room it is left out. */
function drawBeside({ context, dot, wrap, size, taken, soft }: { context: CanvasRenderingContext2D; dot: { x: number; y: number; radius: number; label: string; note: string }; wrap: number; size: number; taken: Box[]; /** What it may cover when there is no other place. */ soft: Box[] }): void {
  const lines: { text: string; font: string; width: number }[] = []
  for (const [text, font] of [[dot.label, bookFace.large], [dot.note, bookFace.small]]) {
    context.font = font
    if (text !== '') for (const line of linesOf({ context: context, text: text, wide: wrap })) lines.push({ text: line, font: font, width: context.measureText(line).width })
  }
  const width = Math.max(...lines.map((line) => line.width)), height = lines.length * lineHeight, reach = dot.radius + 5, middle = size / 2, radius = size / 2 - 4
  /** How far from the middle a line of the box may go to stay on the disc. */
  const room = (top: number): number => { const far = Math.max(Math.abs(top - middle), Math.abs(top + height - middle)); return far >= radius ? 0 : Math.sqrt(radius * radius - far * far) }
  const slide = (top: number): number => Math.max(middle - room(top), Math.min(middle + room(top) - width, dot.x - width / 2))
  const below = dot.y + reach, above = dot.y - reach - height
  const places = [
    { x: dot.x + reach, y: dot.y - height / 2, side: 'left' }, { x: dot.x - reach - width, y: dot.y - height / 2, side: 'right' },
    { x: slide(below), y: below, side: 'center' }, { x: slide(above), y: above, side: 'center' },
    ...[lineHeight, -lineHeight, 2 * lineHeight, -2 * lineHeight].flatMap((shift) => [{ x: dot.x + reach, y: dot.y - height / 2 + shift, side: 'left' }, { x: dot.x - reach - width, y: dot.y - height / 2 + shift, side: 'right' }]),
  ]
  const fits = (place: (typeof places)[number], all: Box[]): boolean => {
    const box = { left: place.x - 2, top: place.y, right: place.x + width + 2, bottom: place.y + height }
    if (dot.x < box.left - 24 || dot.x > box.right + 24 || width > 2 * room(place.y) || place.x < middle - room(place.y) - 3 || place.x + width > middle + room(place.y) + 3) return false
    return !all.some((other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)
  }
  const free = places.find((place) => fits(place, [...taken, ...soft])) ?? places.find((place) => fits(place, taken))
  if (free === undefined) return
  taken.push({ left: free.x - 2, top: free.y, right: free.x + width + 2, bottom: free.y + height })
  context.lineWidth = 3.5
  context.lineJoin = 'round'
  context.strokeStyle = 'rgba(255, 255, 255, .92)'
  context.fillStyle = '#0b0b0b'
  for (const pass of ['stroke', 'fill']) {
    lines.forEach((line, k) => {
      const x = free.side === 'left' ? free.x : free.side === 'right' ? free.x + width - line.width : free.x + (width - line.width) / 2
      context.font = line.font
      if (pass === 'stroke') context.strokeText(line.text, x, free.y + (k + 0.5) * lineHeight)
      else context.fillText(line.text, x, free.y + (k + 0.5) * lineHeight)
    })
  }
}
/** Where the words on the country under the pointer stand: beside it, and always whole. */
function tipBox({ context, tip, pointer, size }: { context: CanvasRenderingContext2D; tip: GlobeTip | null; pointer: { x: number; y: number } | null; size: number }): Box | null {
  if (tip === null || pointer === null) return null
  context.font = bookFace.small
  const width = 30 + context.measureText(tip.text).width + (tip.note === '' ? 0 : 7 + context.measureText(tip.note).width), height = 25
  const left = Math.max(0, Math.min(size - width, pointer.x + 12)), top = pointer.y + 16 + height > size ? pointer.y - 10 - height : pointer.y + 16
  return { left: left, top: top, right: left + width, bottom: top + height }
}
function drawTip({ context, tip, box }: { context: CanvasRenderingContext2D; tip: GlobeTip; box: Box }): void {
  const line = (box.top + box.bottom) / 2 + 1
  context.fillStyle = '#111111'
  context.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top)
  context.fillStyle = tip.color
  context.fillRect(box.left + 8, line - 6, 10, 10)
  context.font = bookFace.small
  context.fillStyle = '#ffffff'
  context.fillText(tip.text, box.left + 23, line)
  context.fillStyle = '#c9c9c2'
  context.fillText(tip.note, box.left + 30 + context.measureText(tip.text).width, line)
}

/** In place of a colour: thin grey stripes on white. */
export const hatched = 'hatched'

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
  signSize,
  news,
  gap = 2,
  serif,
  outlined,
  near,
  wrap,
  tip,
  ease,
  still,
}: {
  marks: GlobeMark[]
  /** Names in the serif face of the page around it, a little larger. */
  serif?: boolean
  /** Countries (ISO numeric codes) with a thin black border. */
  outlined?: string[]
  /** How many pixels beside a country a touch still counts as on it. */
  near?: number
  /** When given, the labels of the marks are broken into lines of at most so many pixels and stay on the disc, beside their dots. */
  wrap?: number
  /** Drawn beside the pointer; the labels make room for it. */
  tip?: GlobeTip | null
  /** The part of the way to its focus the globe turns in a frame. */
  ease?: number
  /** Whether the dashes of the arcs stay where they are. */
  still?: boolean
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
  /** A colour per country (ISO numeric code), under the marks' shading, or `hatched`. */
  fills?: Record<string, string>
  /** Warning signs with their words, drawn after the marks' dots; a sign whose words find no free place keeps only its triangle. */
  signs?: GlobeSign[]
  /** Half the width of a warning sign in pixels, 6 unless a small globe asks for less. */
  signSize?: number
  /** Local news: small dots, labelled last, where there is room. */
  news?: GlobeNews[]
  /** The least space on either side of a label, in pixels. */
  gap?: number
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef({ rotation: [20, -15] as [number, number], dragging: false, moved: false, lastX: 0, lastY: 0, restUntil: 0, pointer: null as { x: number; y: number } | null, land: channels({ hex: plainLand }) })
  const input = useRef({ marks: marks, arcs: arcs, color: color, spin: spin, onPick: onPick, onHover: onHover, land: land ?? plainLand, scale: scale, dots: dots, picked: picked ?? null, fills: fills, signs: signs ?? [], signSize: signSize ?? 6, news: news ?? [], gap: gap, serif: serif ?? false, outlined: outlined ?? [], near: near ?? 0, wrap: wrap ?? 0, tip: tip ?? null, ease: ease ?? 0.07, still: still ?? false })
  const target = useRef<[number, number] | null>(null)
  const longitude = focus === null ? null : focus[0]
  const latitude = focus === null ? null : focus[1]

  // The drawing loop reads what to draw from here, so a new set of marks never restarts it.
  useEffect(() => {
    input.current = { marks: marks, arcs: arcs, color: color, spin: spin, onPick: onPick, onHover: onHover, land: land ?? plainLand, scale: scale, dots: dots, picked: picked ?? null, fills: fills, signs: signs ?? [], signSize: signSize ?? 6, news: news ?? [], gap: gap, serif: serif ?? false, outlined: outlined ?? [], near: near ?? 0, wrap: wrap ?? 0, tip: tip ?? null, ease: ease ?? 0.07, still: still ?? false }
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
    let seen = true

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
    // A globe that nobody can see is not drawn.
    const watch = new IntersectionObserver((entries) => { seen = entries[entries.length - 1].isIntersecting }, { rootMargin: '80px' })
    watch.observe(element)

    const draw = (time: number): void => {
      if (!seen) { frame = requestAnimationFrame(draw); return }
      const now = input.current
      const view = state.current
      if (!view.dragging) {
        if (target.current !== null) {
          const [lambda, phi] = target.current
          const turn = ((lambda - view.rotation[0] + 540) % 360) - 180
          view.rotation = [view.rotation[0] + turn * now.ease, view.rotation[1] + (phi - view.rotation[1]) * now.ease]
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
        context.fillStyle = share !== undefined ? `rgba(${rgb}, ${strength})` : (own === hatched ? '#ffffff' : own ?? landFill)
        context.fill()
      }
      const striped = countries.filter((country) => now.fills?.[String(country.id)] === hatched)
      if (striped.length > 0) {
        context.save()
        context.beginPath()
        for (const country of striped) path(country)
        context.clip()
        context.beginPath()
        for (let x = -size; x < size; x += 5) { context.moveTo(x, size); context.lineTo(x + size, 0) }
        context.strokeStyle = '#85857e'
        context.lineWidth = 1.1
        context.stroke()
        context.restore()
      }
      context.beginPath()
      path(borders)
      context.strokeStyle = '#ffffff'
      context.lineWidth = 0.6
      context.stroke()
      if (now.outlined.length > 0) {
        context.beginPath()
        for (const country of countries) if (now.outlined.includes(String(country.id))) path(country)
        context.strokeStyle = '#0b0b0b'
        context.lineWidth = 1
        context.stroke()
      }
      const chosen = now.picked === null ? undefined : countries.find((country) => String(country.id) === now.picked)
      if (chosen !== undefined) {
        context.beginPath()
        path(chosen)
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
      context.lineDashOffset = now.still ? 0 : -time / 60
      context.lineWidth = 1.4
      context.strokeStyle = `rgba(${rgb}, 0.9)`
      for (const arc of now.arcs) {
        context.beginPath()
        path({ type: 'LineString', coordinates: [arc.from, arc.to] })
        context.stroke()
      }
      context.setLineDash([])

      const centre: [number, number] = [-view.rotation[0], -view.rotation[1]]
      context.font = now.serif ? bookFace.large : '600 12px ui-sans-serif, system-ui, sans-serif'
      context.textBaseline = 'middle'
      const dots: { x: number; y: number; radius: number; label: string; note: string }[] = []
      for (const mark of now.marks.slice(0, now.dots ?? now.marks.length)) {
        if (geoDistance(mark.point, centre) > 1.45) continue
        const spot = projection(mark.point)
        if (spot === null) continue
        const radius = mark.quiet === true ? 3.6 : mark.reach !== undefined ? Math.max(4, mark.reach * (size / 2 - 6)) : now.scale === undefined ? 3 + 7 * Math.sqrt(Math.min(1, mark.share ?? 0.1)) : 3 + 5 * Math.sqrt(Math.min(1, (mark.share ?? 0) / Math.max(now.scale, 1e-9)))
        // A ring as wide as the world ends where the world does.
        context.save()
        if (mark.reach !== undefined) { context.beginPath(); path({ type: 'Sphere' }); context.clip() }
        context.beginPath()
        context.arc(spot[0], spot[1], radius, 0, 2 * Math.PI)
        context.fillStyle = mark.quiet === true ? '#ffffff' : `rgba(${rgb}, ${mark.reach !== undefined && radius > 4 ? 0.2 : 0.95})`
        context.fill()
        context.strokeStyle = '#ffffff'
        context.lineWidth = mark.quiet === true || mark.reach !== undefined ? 4 : 1.5
        context.stroke()
        if (mark.quiet === true || mark.reach !== undefined) {
          context.strokeStyle = mark.quiet === true ? '#111111' : `rgb(${rgb})`
          context.lineWidth = 1.7
          context.stroke()
        }
        context.restore()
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
        dots.push({ x: spot[0], y: spot[1], radius: radius, label: mark.label, note: mark.note ?? '' })
      }
      // Warning signs: a triangle on the country, its words placed with the labels.
      const signed: { x: number; y: number; radius: number; label: string; small: boolean }[] = []
      for (const sign of now.signs) {
        if (geoDistance(sign.point, centre) > 1.4) continue
        const spot = projection(sign.point)
        if (spot === null) continue
        const half = sign.half ?? now.signSize, part = half / 6
        context.beginPath()
        context.moveTo(spot[0], spot[1] - half - 1)
        context.lineTo(spot[0] + half, spot[1] + half - 1)
        context.lineTo(spot[0] - half, spot[1] + half - 1)
        context.closePath()
        context.fillStyle = sign.color
        context.fill()
        context.strokeStyle = '#ffffff'
        context.lineWidth = 1.5 * part
        context.stroke()
        context.fillStyle = '#ffffff'
        context.fillRect(spot[0] - 0.75 * part, spot[1] - 3 * part, 1.5 * part, 3.5 * part)
        context.fillRect(spot[0] - 0.75 * part, spot[1] + 1.5 * part, 1.5 * part, 1.5 * part)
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
      // Labels after the dots, the first mark first: to the right of its dot, else left, below or above, moved inside the globe's square where it would leave it; a label with no free place is left out.
      const around = (dot: { x: number; y: number; radius: number }): Box => ({ left: dot.x - dot.radius, top: dot.y - dot.radius, right: dot.x + dot.radius, bottom: dot.y + dot.radius })
      const taken: Box[] = [...dots, ...(now.wrap > 0 ? [] : signed), ...told].map(around)
      const chip = tipBox({ context: context, tip: now.tip, pointer: view.pointer, size: size })
      if (chip !== null) taken.push(chip)
      if (now.wrap > 0) for (const dot of dots) if (dot.label !== '') drawBeside({ context: context, dot: dot, wrap: now.wrap, size: size, taken: taken, soft: signed.map(around) })
      for (const dot of [...(now.wrap > 0 ? [] : dots.map((dot) => ({ ...dot, small: false }))), ...signed, ...told]) {
        if (dot.label === '') continue
        context.font = now.serif ? (dot.small ? bookFace.small : bookFace.large) : dot.small ? '500 11px ui-sans-serif, system-ui, sans-serif' : '600 12px ui-sans-serif, system-ui, sans-serif'
        const width = context.measureText(dot.label).width
        const reach = dot.radius + 4
        const places = [
          { x: dot.x + reach, y: dot.y },
          { x: dot.x - reach - width, y: dot.y },
          { x: dot.x - width / 2, y: dot.y + reach + 8 },
          { x: dot.x - width / 2, y: dot.y - reach - 8 },
          ...[dot.y + reach + 8, dot.y - reach - 8].map((y) => ({ x: Math.max(2, Math.min(size - width - 2, dot.x - width / 2)), y: y })),
        ]
        // Two names on one line need a gap that is wider than the one between two words.
        const gap = now.gap
        if (gap > 2) places.push(...[17, -17].flatMap((shift) => [{ x: dot.x + reach, y: dot.y + shift }, { x: dot.x - reach - width, y: dot.y + shift }]))
        const free = places.find((place) => {
          const box = { left: place.x - gap, top: place.y - 8, right: place.x + width + gap, bottom: place.y + 8 }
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
      if (chip !== null && now.tip !== null) drawTip({ context: context, tip: now.tip, box: chip })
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
    /** The country under a touch, or the nearest one a finger could have meant. */
    const meant = (x: number, y: number): { id: string; name: string } | null => {
      for (let away = 0; away <= input.current.near; away += 5) {
        for (let turn = 0; turn < (away === 0 ? 1 : 8); turn++) {
          const found = countryAt(x + away * Math.cos((turn * Math.PI) / 4), y + away * Math.sin((turn * Math.PI) / 4))
          if (found !== null) return found
        }
      }
      return null
    }
    let lastHover = 0
    const move = (event: PointerEvent): void => {
      const view = state.current
      if (!view.dragging) {
        const now = performance.now()
        if (input.current.onHover === undefined || now - lastHover < 60) return
        lastHover = now
        const box = element.getBoundingClientRect()
        const x = ((event.clientX - box.left) * size) / box.width
        const y = ((event.clientY - box.top) * size) / box.height
        const hit = countryAt(x, y)
        view.pointer = hit === null ? null : { x: x, y: y }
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
      input.current.onPick?.(meant(((event.clientX - box.left) * size) / box.width, ((event.clientY - box.top) * size) / box.height))
    }
    const leave = (): void => { state.current.pointer = null; input.current.onHover?.(null) }
    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    element.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      watch.disconnect()
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', up)
      element.removeEventListener('pointerleave', leave)
    }
  }, [])

  return <canvas ref={canvas} className="aspect-square w-full cursor-grab touch-none select-none active:cursor-grabbing" role="img" aria-label="Globe" />
}
