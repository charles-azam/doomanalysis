import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { geoGraticule10, geoNaturalEarth1, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json' with { type: 'json' }
import places from '../src/data/answers/places.json' with { type: 'json' }
import spread from '../src/data/century/spread.json' with { type: 'json' }
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import type { Economy } from '../src/data/atlas/metrics.ts'
import { deepCountries } from '../src/data/deep/pages.ts'
import { living, livingOrder } from '../src/data/living.ts'
import { askedCountries, countryId } from '../src/data/place-questions.ts'
import { placeOf } from '../src/data/places.ts'
import { illustrations } from '../src/data/production/figures.ts'
import { routes } from '../src/data/production/index.ts'
import { pictures, pictureSize } from '../src/data/share.ts'
import { ranked, referenceYear } from '../src/model/atlas-present.ts'
import type { Stored } from '../src/model/ask.ts'
import { likeliest } from '../src/model/dress.ts'
import { century } from '../src/model/century/engine.ts'
import { gradeOf, grades as scoreGrades } from '../src/model/century/grades.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { mapScale, missingColor } from '../src/model/map-scale.ts'

/**
 * Draws the pictures social networks show beside a shared link (`src/data/share.ts`) from the data of the pages:
 * the opening map of World, two supply chains of Industries, the globes of Futures and of Century. Run `npm run pictures` after a
 * change of that data, look at the files in `public/share/`, and correct the alt texts if they changed.
 *
 * sharp comes with Astro. Its text engine has to be told to read Computer Modern from node_modules.
 */
const { width, height } = pictureSize
const ink = '#111111'
const soft = '#5c5f5a'
const line = '#d9d9d9'
const green = '#025f56'

const text = ({ x, y, size, words, color = ink, bold = false, anchor = 'start' }: { x: number; y: number; size: number; words: string; color?: string; bold?: boolean; anchor?: 'start' | 'middle' | 'end' }): string =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}"${bold ? ' font-weight="bold"' : ''}>${words.replaceAll('&', '&amp;')}</text>`

/** The mark of the site, drawn as in `public/favicon.svg`. */
const mark = ({ x, y, size }: { x: number; y: number; size: number }): string =>
  `<g transform="translate(${x} ${y}) scale(${size / 32})"><rect width="32" height="32" rx="7" fill="#0b0b0b"/><path d="M6 22a10 10 0 0 1 20 0" fill="none" stroke="#3987e5" stroke-width="3" stroke-linecap="round"/><path d="M16 22l6-7" stroke="#e66767" stroke-width="3" stroke-linecap="round"/></g>`

const head =
  mark({ x: 56, y: 28, size: 44 }) +
  text({ x: 114, y: 61, size: 33, words: 'Doom Analysis', bold: true }) +
  `<path d="M0 98H${width}" stroke="${line}" stroke-width="1.5"/>`

const picture = ({ body }: { body: string }): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="CMU Serif"><rect width="${width}" height="${height}" fill="#ffffff"/>${body}</svg>`

const topology = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const world = feature(topology, topology.objects.countries)
const lands = world.features.map((shape) => ({ shape: shape, numeric: shape.properties.name === 'Kosovo' ? 'XKX' : String(shape.id) }))

/** The map World opens on: GDP in its default year, with the page's scale and key. */
function worldPicture(): string {
  const code = 'NY.GDP.MKTP.CD'
  const rows = observations.rows as unknown as Economy[]
  const year = referenceYear({ rows: rows, code: code })
  const scale = mapScale({ values: rows.flatMap((row) => row.series[code] ?? []).filter((value): value is number => value !== null), unit: 'current US$' })
  const values = new Map(ranked({ rows: rows, code: code, year: year }).map((row) => [row.numeric, row]))
  const drawn = { ...world, features: world.features.filter((shape) => String(shape.id) !== '010') }
  const projection = geoNaturalEarth1().fitExtent([[200, 122], [1172, 540]], drawn)
  const path = geoPath(projection).digits(1)
  const large = new Set(lands.map((land) => land.numeric))
  const countries = lands
    .filter((land) => land.numeric !== '010')
    .map((land) => `<path d="${path(land.shape) ?? ''}" fill="${scale.shade(values.get(land.numeric)?.value)}"/>`)
  const islands = [...values.values()].flatMap((row) => {
    const spot = row.point === undefined || large.has(row.numeric) ? null : projection(row.point as [number, number])
    return spot === null ? [] : [`<circle cx="${spot[0].toFixed(1)}" cy="${spot[1].toFixed(1)}" r="3" fill="${scale.shade(row.value)}"/>`]
  })
  const key = { left: 56, top: 560, width: 1088 }
  const colors = scale.gradient.match(/rgb\([^)]*\)/g) ?? []
  const stops = colors.map((color, index) => `<stop offset="${index / (colors.length - 1)}" stop-color="${color}"/>`)
  const ticks = scale.ticks.map((tick, index) => {
    const x = key.left + key.width * tick.at
    const anchor = index === 0 ? 'start' : index === scale.ticks.length - 1 ? 'end' : 'middle'
    return text({ x: x, y: key.top + 42, size: 23, words: tick.label, color: soft, anchor: anchor })
  })
  return picture({
    body:
      head +
      `<g stroke="#ffffff" stroke-width="0.8">${countries.join('')}${islands.join('')}</g>` +
      text({ x: 53, y: 186, size: 80, words: 'World' }) +
      text({ x: 56, y: 230, size: 27, words: `GDP · ${year}`, color: soft }) +
      text({ x: 56, y: 264, size: 27, words: 'World Bank', color: soft }) +
      `<defs><linearGradient id="scale">${stops.join('')}</linearGradient></defs>` +
      text({ x: key.left, y: key.top - 12, size: 23, words: 'current US$', color: soft }) +
      `<rect x="${key.left + key.width - 106}" y="${key.top - 29}" width="20" height="16" fill="${missingColor}"/>` +
      text({ x: key.left + key.width, y: key.top - 14, size: 23, words: 'No data', color: soft, anchor: 'end' }) +
      `<rect x="${key.left}" y="${key.top}" width="${key.width}" height="14" fill="url(#scale)"/>` +
      ticks.join(''),
  })
}

/** The first routes of two industries, with the line drawings of their pages. */
function industriesPicture(): string {
  const strip = ({ slug, top }: { slug: string; top: number }): string => {
    const route = routes[slug][0]
    const figures = route.figures.split(' ')
    const step = 1088 / route.steps.length
    const zoom = 1.7
    const stages = route.steps.map(([name], index) => {
      const middle = 56 + step * (index + 0.5)
      const [drawing, accent] = illustrations[figures[index]]
      const arrow = index === 0 ? '' : `<path d="M${middle - step / 2 - 17} ${top + 74}h28" stroke="#8fa29c" stroke-width="1.6"/><path d="M${middle - step / 2 + 17} ${top + 74}l-9 -5v10Z" fill="#8fa29c"/>`
      return (
        arrow +
        `<g transform="translate(${middle - 38 * zoom} ${top + 38}) scale(${zoom})" fill="none" stroke="#172823" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"><path d="${drawing}"/>${accent === undefined ? '' : `<path d="${accent}" stroke="${green}" stroke-width="1.6"/>`}</g>` +
        text({ x: middle, y: top + 144, size: 24, words: name, color: green, anchor: 'middle' })
      )
    })
    return `<path d="M56 ${top - 14}H1144" stroke="${ink}" stroke-width="1.5"/>` + text({ x: 56, y: top + 18, size: 24, words: route.title, color: soft }) + stages.join('')
  }
  return picture({
    body: head + text({ x: 53, y: 186, size: 80, words: 'Industries' }) + strip({ slug: 'steel', top: 232 }) + strip({ slug: 'semiconductors', top: 420 }),
  })
}

/** A globe with one colour per country, as on the pages of Futures. Land without a grade stays grey. */
function globe({ x, y, radius, turn, fills }: { x: number; y: number; radius: number; turn: [number, number]; fills: Map<string, string> }): string {
  const projection = geoOrthographic().clipAngle(90).precision(0.4).translate([x, y]).scale(radius).rotate(turn)
  const path = geoPath(projection).digits(1)
  const countries = lands.map((land) => `<path d="${path(land.shape) ?? ''}" fill="${fills.get(land.numeric) ?? '#dfdfda'}"/>`)
  return (
    `<circle cx="${x}" cy="${y}" r="${radius}" fill="#f7f7f5"/>` +
    `<path d="${path(geoGraticule10()) ?? ''}" fill="none" stroke="#e4e4e0" stroke-width="0.8"/>` +
    `<g stroke="#ffffff" stroke-width="0.9">${countries.join('')}</g>` +
    `<circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="#c9c9c4" stroke-width="1.4"/>`
  )
}

/** The colour of the likeliest grade of each country, for the countries of `/country-futures/`. */
const gradeColors = ({ sharesOf }: { sharesOf: (iso3: string) => number[] | undefined }): Map<string, string> =>
  new Map(
    askedCountries.flatMap(({ iso3 }): [string, string][] => {
      const place = placeOf({ iso3: iso3 })
      const shares = sharesOf(iso3)
      return place === undefined || shares === undefined ? [] : [[place.numeric, living[likeliest({ shares: shares, grades: [...livingOrder] }).grade].color]]
    }),
  )

/** Jev's grades today come first in its answer for a country. */
const answers = places.answers as Record<string, Stored>
const today = gradeColors({ sharesOf: (iso3) => answers[countryId(iso3)]?.value.slice(0, livingOrder.length) })

const grades = ({ x, y, step }: { x: number; y: number; step: number }): string =>
  livingOrder
    .map((grade, index) => `<rect x="${x}" y="${y + step * index - 17}" width="20" height="20" fill="${living[grade].color}"/>` + text({ x: x + 32, y: y + step * index, size: 24, words: living[grade].name }))
    .join('')

function futuresPicture(): string {
  if (deepCountries === null) throw new Error('No futures: run npm run futures first')
  const overviews = new Map(deepCountries.countries.map((country) => [country.iso3, country.grades]))
  const later = gradeColors({ sharesOf: (iso3) => overviews.get(iso3) })
  const turn: [number, number] = [-20, -15]
  return picture({
    body:
      head +
      text({ x: 53, y: 186, size: 80, words: 'Futures' }) +
      ['How a woman of the low', 'or middle class lives,', 'as judged by Jev'].map((words, index) => text({ x: 56, y: 236 + 32 * index, size: 25, words: words, color: soft })).join('') +
      grades({ x: 56, y: 372, step: 36 }) +
      globe({ x: 575, y: 362, radius: 186, turn: turn, fills: today }) +
      globe({ x: 965, y: 362, radius: 186, turn: turn, fills: later }) +
      text({ x: 575, y: 152, size: 30, words: 'Today', bold: true, anchor: 'middle' }) +
      text({ x: 965, y: 152, size: 30, words: '2100', bold: true, anchor: 'middle' }) +
      text({ x: 965, y: 592, size: 25, words: `most often over ${deepCountries.futures} futures`, color: soft, anchor: 'middle' }),
  })
}

/** The life score of every country in 2025, and in the middle of all futures in 2100, in the colours of the book. */
function centuryPicture(): string {
  const run = century({ setup: loadSetup({ from: 2025 }), seed: 1, to: 2025 })
  const colored = (score: (iso3: string, at: number) => number): Map<string, string> => new Map(run.ids.flatMap((iso3, at) => { const place = placeOf({ iso3: iso3 }); return place ? [[place.numeric, scoreGrades[gradeOf({ share: score(iso3, at) })].color]] : [] }))
  const now = colored((_, at) => (run.series.health[at] + run.series.safety[at] + run.series.comfort[at] + run.series.surroundings[at]) / 4)
  const later = colored((iso3) => (spread.countries as unknown as Record<string, { share: number[][] }>)[iso3].share.at(-1)![1])
  const turn: [number, number] = [-20, -15]
  const step = 36
  return picture({
    body:
      head +
      text({ x: 53, y: 186, size: 74, words: 'Century' }) +
      ['A history of the 21st', 'century, written in 2100,', 'from a simulation of', `${run.ids.length} countries`].map((words, index) => text({ x: 56, y: 236 + 32 * index, size: 25, words: words, color: soft })).join('') +
      scoreGrades.map((grade, index) => `<rect x="56" y="${401 + step * index - 17}" width="20" height="20" fill="${grade.color}"/>` + text({ x: 88, y: 401 + step * index, size: 24, words: grade.name })).join('') +
      globe({ x: 575, y: 362, radius: 186, turn: turn, fills: now }) +
      globe({ x: 965, y: 362, radius: 186, turn: turn, fills: later }) +
      text({ x: 575, y: 152, size: 30, words: '2025', bold: true, anchor: 'middle' }) +
      text({ x: 965, y: 152, size: 30, words: '2100', bold: true, anchor: 'middle' }) +
      text({ x: 965, y: 592, size: 25, words: `the middle of ${spread.futures.toLocaleString('en-US')} futures`, color: soft, anchor: 'middle' }),
  })
}

function sitePicture(): string {
  const parts = [
    ['World', 'countries today'],
    ['Industries', 'how things are made'],
    ['Futures', 'what could happen by 2100'],
  ]
  const rows = parts.map(([name, what], index) => {
    const top = 268 + 68 * index
    return `<path d="M56 ${top}H556" stroke="${index === 0 ? ink : line}" stroke-width="1.5"/>` + text({ x: 56, y: top + 45, size: 33, words: name }) + text({ x: 556, y: top + 45, size: 26, words: what, color: soft, anchor: 'end' })
  })
  // The names of the grades have different lengths, so each swatch gets its own place.
  const swatches = [642, 740, 838, 930, 1034]
  const key = livingOrder.map((grade, index) => `<rect x="${swatches[index]}" y="581" width="18" height="18" fill="${living[grade].color}"/>` + text({ x: swatches[index] + 25, y: 597, size: 22, words: living[grade].name, color: soft }))
  return picture({
    body:
      mark({ x: 56, y: 76, size: 72 }) +
      text({ x: 54, y: 222, size: 66, words: 'Doom Analysis', bold: true }) +
      rows.join('') +
      globe({ x: 893, y: 264, radius: 234, turn: [-20, -15], fills: today }) +
      text({ x: 893, y: 552, size: 22, words: 'How a woman of the low or middle class lives today, by Jev', color: soft, anchor: 'middle' }) +
      key.join(''),
  })
}

const fonts = mkdtempSync(join(tmpdir(), 'doom-pictures-'))
const fontFolder = join(import.meta.dirname, '..', 'node_modules', 'computer-modern', 'fonts')
writeFileSync(join(fonts, 'fonts.conf'), `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${fontFolder}</dir><cachedir>${fonts}</cachedir></fontconfig>`)
process.env.FONTCONFIG_FILE = join(fonts, 'fonts.conf')
process.env.PANGOCAIRO_BACKEND = 'fontconfig'
const { default: sharp } = await import('sharp')

const drawings = { site: sitePicture(), world: worldPicture(), industries: industriesPicture(), futures: futuresPicture(), century: centuryPicture() }
for (const [name, svg] of Object.entries(drawings)) {
  const { path } = pictures[name as keyof typeof drawings]
  const file = await sharp(Buffer.from(svg)).png({ palette: true, quality: 95, compressionLevel: 9 }).toFile(join(import.meta.dirname, '..', 'public', path))
  console.log(`${path} ${file.width} × ${file.height}, ${Math.round(file.size / 1000)} kB`)
}
