import { adaptive, firstYear, isGrain, keys, products, type Plan, type Product, type Shock, type World, type Run } from './types.ts'
import { address, editions, expand, regionFor } from './editions.ts'
import { simulate } from './solve.ts'
import { amount, changeName, dates, placeName, signed } from './readings.ts'
import { vintage } from './seasons.ts'

/** These are authored what-ifs. No number here estimates the likelihood of an event. */
type Episode = {
  key: Product
  from: string
  to: string
  cut: number
  name: string
  title: string
  premise: string
  choice: string
}
export const episodes: Episode[] = [
  {
    key: 'rice',
    from: 'IND',
    to: 'KEN',
    cut: 67,
    name: 'Rice controls',
    title: 'India holds back two thirds of its rice exports.',
    premise: 'India cuts rice exports by 67% for three years. Kenya has to find another supplier.',
    choice: 'Keep Indian exports open',
  },
  {
    key: 'memory',
    from: 'KOR',
    to: 'VNM',
    cut: 55,
    name: 'Memory rationing',
    title: 'Data centres get first pick.',
    premise: 'South Korea reserves memory chips for domestic data centres. Its exports fall 55%. What can Vietnam buy elsewhere?',
    choice: 'Release the reserved chips',
  },
  {
    key: 'insulin',
    from: 'DNK',
    to: 'FRA',
    cut: 70,
    name: 'The insulin recall',
    title: 'France faces an insulin recall.',
    premise: 'A factory recall cuts Danish exports of packaged insulin by 70%. French buyers turn to their other suppliers.',
    choice: 'Prevent the recall',
  },
  {
    key: 'maize',
    from: 'USA',
    to: 'COL',
    cut: 45,
    name: 'Maize dispute',
    title: 'Fewer ships reach Colombia.',
    premise: 'A dispute over US grain contracts cuts maize exports by 45%. Can Colombia cover the gap?',
    choice: 'Settle the dispute',
  },
  {
    key: 'lng',
    from: 'QAT',
    to: 'PAK',
    cut: 60,
    name: 'Gas on hold',
    title: 'Fewer tankers reach Pakistan.',
    premise: 'An extended shutdown at a Qatari terminal cuts liquefied gas exports by 60%. Pakistan has few existing suppliers to call.',
    choice: 'Reopen the terminal',
  },
  {
    key: 'copper',
    from: 'CHL',
    to: 'USA',
    cut: 50,
    name: 'Copper strike',
    title: 'The copper strike reaches America.',
    premise: 'A miners’ strike halves Chilean copper cathode exports. US orders compete for the remaining supply.',
    choice: 'Accept the union deal',
  },
  {
    key: 'solar',
    from: 'CHN',
    to: 'BRA',
    cut: 40,
    name: 'Solar quotas',
    title: 'The solar boom meets a border.',
    premise: 'China reserves more solar modules for its own grid. Exports fall 40%. Can other suppliers fill Brazil’s orders?',
    choice: 'Lift the export cap',
  },
  {
    key: 'equipment',
    from: 'NLD',
    to: 'KOR',
    cut: 65,
    name: 'The factory queue',
    title: 'The machines that make the chips.',
    premise: 'New licences cut Dutch exports of chipmaking equipment by 65%. South Korean buyers search for other sellers.',
    choice: 'Approve the licences',
  },
  {
    key: 'wheat',
    from: 'ARG',
    to: 'BRA',
    cut: 60,
    name: 'Bread politics',
    title: 'Whose wheat is it?',
    premise: 'An election turns on the price of bread. Argentina cuts wheat exports by 60%, leaving its neighbours to find the difference.',
    choice: 'Reject the export limit',
  },
  {
    key: 'processors',
    from: 'MYS',
    to: 'CHN',
    cut: 70,
    name: 'The test floor',
    title: 'A bottleneck after the factory.',
    premise:
      'A shutdown in packaging and testing cuts Malaysian processor and controller exports by 70%. Chinese buyers place replacement orders.',
    choice: 'Keep the lines running',
  },
  {
    key: 'oil',
    from: 'SAU',
    to: 'JPN',
    cut: 50,
    name: 'The oil quota',
    title: 'Half the oil stays in port.',
    premise: 'Saudi Arabia halves crude exports. Japan tries to replace the missing shipments through existing trade links.',
    choice: 'End the quota',
  },
  {
    key: 'wheat',
    from: 'AUS',
    to: 'IDN',
    cut: 55,
    name: 'Rain on the grain',
    title: 'The wheat is ready. The port is not.',
    premise: 'Flooded railways cut Australian wheat exports by 55%. Indonesian mills have to draw on other sources.',
    choice: 'Restore the railway',
  },
  {
    key: 'rice',
    from: 'VNM',
    to: 'PHL',
    cut: 50,
    name: 'The delta bargain',
    title: 'The delta keeps half its exports.',
    premise: 'Vietnam builds a domestic reserve by halving rice exports. What happens across the sea in the Philippines?',
    choice: 'Share the harvest',
  },
  {
    key: 'oil',
    from: 'CAN',
    to: 'USA',
    cut: 100,
    name: 'Oil isolation',
    title: 'What if oil stopped crossing borders?',
    premise: 'Every country stops exporting crude for three years. Follow the US, starting with its largest supplier, Canada.',
    choice: 'Restore global oil trade',
  },
  {
    key: 'insulin',
    from: 'FRA',
    to: 'ESP',
    cut: 60,
    name: 'The cold chain',
    title: 'The refrigerators go dark.',
    premise: 'A refrigeration failure cuts French insulin exports by 60%. Spain turns to its other trading partners.',
    choice: 'Fund backup cooling',
  },
  {
    key: 'maize',
    from: 'BRA',
    to: 'EGY',
    cut: 65,
    name: 'The fuel mandate',
    title: 'An engine competes for grain.',
    premise: 'A Brazilian fuel mandate diverts maize to ethanol. Exports fall 65%. Egypt must cover the difference.',
    choice: 'Waive the mandate',
  },
  {
    key: 'urea',
    from: 'OMN',
    to: 'IND',
    cut: 80,
    name: 'The nitrogen squeeze',
    title: 'A fertiliser plant goes quiet.',
    premise: 'Gas rationing cuts Omani urea exports by 80%. How much can India replace?',
    choice: 'Restore the gas supply',
  },
  {
    key: 'processors',
    from: 'USA',
    to: 'MEX',
    cut: 40,
    name: 'The border queue',
    title: 'Across the border, a parts shortage.',
    premise: 'New controls cut US exports of processors and controllers by 40%. Mexican factories look for replacements.',
    choice: 'Exempt the factories',
  },
  {
    key: 'rice',
    from: 'THA',
    to: 'ZAF',
    cut: 60,
    name: 'The reserve vote',
    title: 'A rice vote reaches South Africa.',
    premise: 'Thailand votes to rebuild its rice reserves. Exports fall by 60%, leaving South African buyers competing for alternatives.',
    choice: 'Cancel the restriction',
  },
  {
    key: 'maize',
    from: 'USA',
    to: 'MEX',
    cut: 50,
    name: 'The river runs low',
    title: 'Too little water to move the grain.',
    premise: 'Barges run half empty on the Mississippi. US maize exports fall 50%. Mexico seeks other sellers.',
    choice: 'Move the grain by rail',
  },
]
export const years = [2029, 2034, 2039, 2044, 2050]
export const total = 1000
export type Visit = { id: number; step: number; choices: number; follow?: string }
export const opening: Visit = { id: 1, step: 0, choices: 0 }
export function readVisit(query: string): Visit {
  const p = new URLSearchParams(query)
  const integer = (name: string, first: number, end: number) => {
    const n = Number(p.get(name))
    return Number.isInteger(n) && n >= first && n <= end ? n : first
  }
  const follow = p.get('follow') ?? ''
  return {
    id: integer('future', 1, total),
    step: integer('chapter', 1, years.length) - 1,
    choices: integer('choices', 0, 2 ** years.length - 1),
    ...(/^(?:[A-Z0-9]{3}|EU27)$/.test(follow) ? { follow } : {}),
  }
}
export function visitURL(v: Visit) {
  const p = new URLSearchParams({ future: String(v.id) })
  if (v.step) p.set('chapter', String(v.step + 1))
  if (v.choices) p.set('choices', String(v.choices))
  if (v.follow) p.set('follow', v.follow)
  return '/simulate/?' + p.toString()
}
// A repeatable permutation for a numbered story, independent of the order readers visit it.
function pick(id: number, offset: number, n: number) {
  let x = Math.imul(id + offset * 1009, 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) % n
}
export function cast(id: number) {
  const pool = episodes.slice()
  const picked = [pool.splice((id - 1) % episodes.length, 1)[0]]
  for (let i = 1; i < years.length; i++) {
    const valid = pool.filter(
      (e) =>
        !picked.some((p) => p.to === e.to || p.key === e.key) &&
        (i === years.length - 1 ||
          episodes.some(
            (g) => isGrain(g.key) && g.key !== e.key && g.to !== e.to && !picked.some((p) => p.to === g.to || p.key === g.key),
          )) &&
        (i !== years.length - 1 || isGrain(e.key)),
    )
    const next = valid[pick(id, i, valid.length)] ?? pool.find((e) => e.key !== picked.at(-1)?.key)!
    pool.splice(pool.indexOf(next), 1)
    picked.push(next)
  }
  return picked
}
export function another({ id, step, random }: { id: number; step: number; random: number }) {
  const current = cast(id)
  const last = current[step]
  const candidates = episodes.map((e, i) => ({ e, i })).filter(({ e }) => e.key !== last.key && e.to !== last.to && e !== current[0])
  const draw = Math.floor(random * candidates.length * (total / episodes.length))
  return candidates[draw % candidates.length].i + 1 + Math.floor(draw / candidates.length) * episodes.length
}
const cut = (iso: string, key: Product, pct: number): PartialShock => ({ iso, key, kind: 'exports', pct: -pct })
const crop = (iso: string, key: Product, pct: number): PartialShock => ({ iso, key, kind: 'production', pct })
type PartialShock = Pick<Shock, 'key' | 'kind' | 'iso' | 'pct'>
// Parallel events inside a chapter. Some are favourable production changes.
// No claim of causality between the threads.
const threads: PartialShock[][] = [
  [cut('THA', 'rice', 35), cut('KOR', 'memory', 45), cut('S19', 'processors', 65), cut('JPN', 'equipment', 32), cut('RUS', 'urea', 40)],
  [cut('UKR', 'maize', 65), cut('RUS', 'wheat', 75), cut('UKR', 'wheat', 85), crop('CAN', 'wheat', 14), cut('CHL', 'copper', 15)],
  [cut('QAT', 'lng', 70), cut('QAT', 'urea', 60), cut('SAU', 'oil', 50), cut('OMN', 'urea', 50), cut('ARE', 'oil', 45)],
  [crop('NGA', 'rice', 35), crop('ETH', 'wheat', 35), crop('KEN', 'maize', 25), cut('CHN', 'solar', 30), cut('MYS', 'processors', 25)],
  [crop('AUS', 'wheat', 20), crop('BRA', 'maize', 10), crop('IND', 'rice', 15), cut('CHN', 'memory', 37), cut('NLD', 'equipment', 35)],
  [cut('USA', 'oil', 36), cut('ARG', 'maize', 42), cut('KOR', 'memory', 28), crop('VNM', 'rice', 20), cut('SGP', 'processors', 25)],
  [crop('BGD', 'rice', 22), crop('IND', 'wheat', 15), cut('DNK', 'insulin', 20), cut('RUS', 'urea', 35), cut('ARE', 'lng', 50)],
  [crop('IDN', 'rice', 15), crop('EGY', 'wheat', 20), cut('SAU', 'urea', 45), cut('IRQ', 'oil', 25), cut('CHN', 'copper', 20)],
]
export function storyPlan({ id, choices }: Visit): Plan {
  const shocks: Shock[] = []
  const list = cast(id)
  list.forEach((e, i) => {
    const year = years[i],
      start = year - (i === 4 ? 2 : 1),
      end = start + 2
    const remove = Boolean(choices & (1 << i))
    const global = e.cut === 100
    if (!remove) shocks.push({ ...cut(global ? 'ALL' : e.from, e.key, e.cut), start, end })
    const simultaneous = threads[id === 1 ? i : pick(id, 11 + i, threads.length)]
    simultaneous.forEach((s, j) => {
      if (s.key === e.key && (global || s.iso === e.from)) return
      shocks.push({ ...s, start: j === 0 && i !== 4 ? year : start, end })
    })
  })
  return { seed: 1 + ((id - 1) % 100), rules: { ...adaptive, nutrition: 'population', fertilizer: 0.1 }, shocks }
}
export function labURL({ plan, focus, market, year }: { plan: Plan; focus: string; market: Product; year: number }) {
  return '/lab/' + address({ plan, edition: editions.find((e) => e.id === 'blank')!, focus, market, year, custom: true })
}
export function playback({ world, visit }: { world: World; visit: Visit }) {
  const plan = storyPlan(visit)
  const run = simulate({ plan: expand({ plan, world }), world })
  return { plan, run }
}
export type Playback = { plan: Plan; run: Run }
export function report({ world, visit, play }: { world: World; visit: Visit; play: Playback }) {
  const { step, id } = visit
  const list = cast(id)
  const e = list[step],
    year = years[step],
    key = e.key
  const { plan, run } = play
  const i = year - firstYear,
    frame = run[key][i],
    row = frame.rows[e.to],
    last = run[key][i - 1].rows[e.to]
  const book = world.books[key],
    base = book.nodes[e.to],
    anchor = world.places[e.from],
    focus = world.places[e.to]
  const routeIndex = book.routes.findIndex(([a, b]) => a === e.from && b === e.to)
  const route = book.routes[routeIndex]
  if (!route || !anchor.point || !focus.point) throw Error('Missing story link ' + e.name)
  const changed = Boolean(visit.choices & (1 << step))
  const main = labURL({ plan, market: key, focus: e.to, year })
  const places = [anchor, focus].map((p) => ({ name: p.name, point: p.point!, numeric: p.numeric!, url: p.url! }))
  const country = visit.follow && Object.hasOwn(world.places, visit.follow) ? visit.follow : e.to
  const here = world.places[country]
  const activity = keys.flatMap((market) => {
    const code = regionFor({ market, focus: country })
    const local = run[market][i].rows[code]
    if (!local || !local.target) return []
    return [
      {
        market,
        code,
        gap: local.shortfall,
        imports: local.imports,
        stock: local.closing,
        target: local.target,
        link: labURL({ plan, focus: country, market, year }),
      },
    ]
  })
  const others = plan.shocks
    .filter((s) => s.start <= year && s.end >= year && !(s.key === key && (s.iso === e.from || s.iso === 'ALL')))
    .map((s) => ({
      label: placeName(world, s.iso),
      key: s.key,
      description: products[s.key][0] + ' · ' + changeName[s.kind].toLowerCase() + ' ' + signed(s.pct),
      dates: dates(s),
      url: labURL({ plan, market: s.key, focus: s.iso, year }),
    }))
  const links = book.routes
    .filter(([a, b]) => a === e.from && b !== e.to && world.places[b].point)
    .sort((a, b) => b[2] - a[2])
    .slice(0, 14)
    .map((r) => world.places[r[1]].point!)
  const impacts = Object.values(frame.rows).filter((r) => r.shortfall > 0).length
  const hit = Object.values(frame.rows).filter((r) => r.target > 0).length
  return {
    list,
    e,
    year,
    key,
    changed,
    row,
    last,
    base,
    from: places[0],
    to: places[1],
    links,
    yearOfHarvest: vintage({ year, seed: plan.seed! }),
    route: route[2],
    delivered: route[2] * frame.delivered[e.from] + (frame.extra[routeIndex] ?? 0),
    share: route[2] / base.imports,
    main,
    others,
    activity,
    impacts,
    hit,
    local: { name: here.name, iso: country, url: here.url },
    shown: amount(key, row.shortfall),
  }
}
export type Report = ReturnType<typeof report>
