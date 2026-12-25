import test from 'node:test'
import assert from 'node:assert/strict'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { betweenAreas } from '../src/model/century/middle-file.ts'
import type { EventType, Setup } from '../src/model/century/setup.ts'

test('Neighbours share their slow luck, and heat and arrivals from wars bring conflicts to the places they should', () => {
  // Made up: two areas of three countries. The middle countries stand at 2 and 6.
  assert.equal(betweenAreas({ values: [1, 2, 9, 5, 6, 7], areas: ['a', 'a', 'a', 'b', 'b', 'b'] }), 2)

  const setup = loadSetup({ from: 2025 }), places = setup.start.countries, areas = places.map((country) => setup.rates.areas[country.region])
  assert.equal(new Set(areas).size, 7)
  assert.ok(areas.every((area) => area !== undefined))
  const seeds = Array.from({ length: 24 }, (_, seed) => 700 + seed)
  const runs = (changed: Setup) => seeds.map((seed) => century({ setup: changed, seed: seed, to: 2075, quiet: true }))
  const count = places.length, growth = (run: ReturnType<typeof century>): number[] => places.map((_, k) => 2 * Math.log(run.series.gdp[50 * count + k] / run.series.gdp[k]))
  const spread = (set: ReturnType<typeof runs>): number => set.reduce((sum, run) => sum + betweenAreas({ values: growth(run), areas: areas }), 0) / set.length

  // Without a shared part the areas end closer together.
  const { growth: rule } = setup.rates, alone: Setup = { ...setup, rates: { ...setup.rates, growth: { ...rule, slow: { ...rule.slow, area: { spread: 0, carry: rule.slow.area.carry } } } } }
  const now = runs(setup)
  assert.ok(spread(now) > 1.15 * spread(runs(alone)), `${spread(now)} against ${spread(runs(alone))}`)

  // A tenfold effect of heat falls on hot and poor countries, and leaves cool or rich ones as they were.
  const fixed = (id: string, value: number): Setup => ({ ...setup, numbers: { ...setup.numbers, [id]: { low: value, value: value, high: value } } })
  const fights = (set: ReturnType<typeof runs>, which: (k: number) => boolean): number => set.reduce((sum, run) => { for (let k = 0; k < count; k++) if (which(k)) for (let year = 2; year <= 50; year++) sum += Number(run.series.civil[year * count + k] > 0 && run.series.civil[(year - 1) * count + k] === 0); return sum }, 0)
  const heat = places.map((country) => setup.goods.temperature[country.iso3])
  const hot = (k: number): boolean => heat[k] >= 20 && places[k].gdp < 5000, cool = (k: number): boolean => heat[k] < 15
  const none = runs(fixed('conflict-per-degree', 0)), much = runs(fixed('conflict-per-degree', 100))
  // Many hot and poor countries fight without it already, so the rise is smaller than the change of the chance.
  const [hotter, cooler] = [hot, cool].map((which) => fights(much, which) / fights(none, which))
  assert.ok(hotter > 1.1 && hotter > cooler, `hot and poor ×${hotter.toFixed(2)}, cool ×${cooler.toFixed(2)}`)
  assert.ok(fights(much, cool) < 1.15 * fights(none, cool) + 3, `${fights(much, cool)} against ${fights(none, cool)}`)

  // Refugees from wars go next door, so a large effect of arrivals adds conflicts too.
  assert.ok(fights(runs(fixed('conflict-per-arrivals', 60)), () => true) > fights(runs(fixed('conflict-per-arrivals', 0)), () => true))

  // Starts in the past know neither number: the studies came later.
  const old = loadSetup({ from: 1990 }), told = { ...old, numbers: { ...old.numbers, 'conflict-per-degree': { low: 100, value: 100, high: 100 }, 'conflict-per-arrivals': { low: 60, value: 60, high: 60 } } }
  assert.deepEqual([...century({ setup: old, seed: 3, to: 2025, quiet: true }).series.civil], [...century({ setup: told, seed: 3, to: 2025, quiet: true }).series.civil])
})

test('Every cause an event names is one that moved its chance, and democracy falls no faster than on record', () => {
  const setup = loadSetup({ from: 2025 })
  const may: Partial<Record<EventType, EventType[]>> = {
    coup: ['slump', 'shortage', 'coup', 'coup-failed', 'conflict-start', 'war-start', 'conflict-rise', 'conflict-cool'],
    'democracy-falls': ['slump', 'coup', 'coup-failed', 'move'], 'democracy-rises': ['slump', 'coup', 'coup-failed', 'move'], uprising: ['slump', 'coup', 'coup-failed', 'move', 'conflict-start', 'war-start', 'conflict-rise', 'conflict-cool'],
    'power-changes': ['slump', 'shortage', 'war-start'], 'conflict-end': ['conflict-start', 'war-start', 'conflict-rise', 'conflict-cool', 'uprising', 'clash', 'interstate-war', 'interstate-rise', 'interstate-end'],
    clash: ['clash', 'interstate-war', 'interstate-rise', 'democracy-falls', 'takeover', 'coup', 'conflict-start', 'war-start', 'conflict-rise', 'conflict-cool'],
    'interstate-war': ['clash', 'interstate-war', 'interstate-rise', 'democracy-falls', 'takeover', 'coup', 'conflict-start', 'war-start', 'conflict-rise', 'conflict-cool'],
  }
  const great = ['CHN', 'FRA', 'GBR', 'RUS', 'USA']
  let falls = 0, years = 0, uprisings = 0
  for (const seed of [11, 12, 13]) {
    const run = century({ setup: setup, seed: seed, to: 2100 }), count = run.ids.length, last = (run.stopped ?? 2101) - 1
    for (const event of run.events) {
      const causes = event.because.map((n) => run.events[n])
      assert.ok(causes.every((cause) => cause.n < event.n && cause.year <= event.year), `event ${event.n} of ${seed} names a later cause`)
      const allowed = may[event.type]
      if (allowed) for (const cause of causes) assert.ok(allowed.includes(cause.type), `${event.type} ${event.key} of ${seed} names ${cause.type} ${cause.key}`)
      // Another state ends a fight at home only by breaking a group there, in a fight of its own with that country.
      if (event.type === 'conflict-end') for (const cause of causes) if (cause.places.length > 1) assert.ok(cause.places.includes(event.places[0]), `${event.key} names ${cause.key}`)
      // Two states fight again because of their own last fight. Only a great power that strikes from afar comes for what goes on in the other country, its fights with others among it.
      if (event.type === 'clash' || event.type === 'interstate-war') for (const cause of causes) if (cause.type === 'clash' || (cause.type === 'interstate-war' && event.detail !== 'ally')) assert.ok(cause.key.split(':')[1] === event.key.split(':')[1] || (event.places.some((iso3) => great.includes(iso3)) && cause.places.some((iso3) => event.places.includes(iso3) && !great.includes(iso3))), `${event.key} names ${cause.key}`)
      // Marches bring a government down, or a side without arms at the end of a fight.
      if (event.type === 'uprising') { uprisings++; assert.ok(causes.some((cause) => cause.detail === 'protest' || ['conflict-start', 'war-start', 'conflict-rise', 'conflict-cool'].includes(cause.type)), `uprising ${event.key} of ${seed} has neither a march nor a fight behind it`) }
    }
    const broken = new Set(run.events.filter((event) => ['coup', 'takeover', 'conflict-end'].includes(event.type)).map((event) => `${event.places[0]}:${event.year}`))
    for (let year = 2027; year <= last; year++) for (let k = 0; k < count; k++) if (!broken.has(`${run.ids[k]}:${year}`)) { years++; falls += Number(run.series.libdem[(year - 2026) * count + k] - run.series.libdem[(year - 2025) * count + k] > 0.25) }
  }
  assert.ok(uprisings > 10)
  // On the record one country-year in 5,600 since 1960: Tunisia in 2022 and little else.
  assert.ok(falls / years < 1 / 2000, `${falls} falls beyond a quarter of the scale in ${years} country-years`)
})
