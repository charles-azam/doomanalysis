import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { atlas, edge, height, placed, pointsOf, width, type Box } from '../src/components/century/replay/labels.ts'
import { alone, auc, brier, crps, firstOf, hits, holds, lastMeasured, lined, lineOf, outsideOf, pointAt, quantities, ranged, scoreOf, valueOf, walked, type EnergyRecord, type Famines, type History, type Move, type Path, type Replay, type Risk, type Rivals, type Rule, type Score, type UnThen } from '../src/model/century/replay.ts'
import { added, against, beside, bestOf, caught, established, followed, headline, kept, lost, outranged, ranges, shiftsOf, standing, summed, totalled, versions, without } from '../src/model/century/replay-words.ts'
import { countedIn, recordedIn, soonIds } from '../src/model/century/soon.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
const energy = read<{ record: EnergyRecord }>('energy').record
const near = (a: number, b: number, what: string): void => assert.ok(Math.abs(a - b) <= 6e-4 * Math.max(1, Math.abs(b)), `${what}: ${a} against ${b}`)

test('The replay page: scores, sentences and runs all come back out of the committed files', () => {
  // Made-up cases first: a perfect order, a useless one, and one pair of three upside down.
  const cases = (chances: readonly number[], happened: readonly boolean[]): { chance: number; happened: boolean }[] => chances.map((chance, at) => ({ chance: chance, happened: happened[at] }))
  assert.equal(auc({ cases: cases([0.9, 0.8, 0.1], [true, true, false]) }), 1)
  assert.equal(auc({ cases: cases([0.5, 0.5], [true, false]) }), 0.5)
  assert.equal(auc({ cases: cases([0.2, 0.9, 0.5, 0.1], [true, true, false, false]) }), 0.75)
  assert.equal(brier({ cases: cases([1, 0.5], [true, false]) }), 0.125)
  const miss = { id: 'life', countries: 1, until: 2023, engine: 2, still: 2.5, trend: 3, pace: 2.5, peers: 2.5, cloud: 1, inside: 1, rival: { cloud: 2, inside: 0.8 }, peer: { cloud: 2.5, inside: 0.8 }, lead: { gain: 0.5, low: 0.1, high: 0.9, behind: 0.01 } } as const
  assert.equal(against({ miss: miss }), 'wins')
  for (const simple of ['still', 'trend', 'pace', 'peers'] as const) assert.equal(against({ miss: { ...miss, [simple]: 1.9 } }), 'loses', `${simple} alone is enough to beat the engine`)
  assert.equal(against({ miss: { ...miss, pace: 2.01 } }), 'level')
  assert.deepEqual([standing({ lead: { gain: 0.1, low: 0.01, high: 0.2, behind: 0.01 } }), standing({ lead: { gain: 0.1, low: -0.01, high: 0.2, behind: 0.1 } }), standing({ lead: { gain: -0.1, low: -0.2, high: 0.1, behind: 0.8 } })], ['leads', 'unsure', 'loses'])

  // The rival with a range, on three made-up countries that moved by 0, 2 and 7 in 20 years: the middle one sets the pace, and in 80 years the distances of -2, 0 and 5 double.
  const moves: Move[] = [{ change: 7, years: 20 }, { change: 0, years: 20 }, { change: 2, years: 20 }]
  const guesses = ranged({ now: 100, pace: 0.1, years: 80, moves: moves })
  assert.deepEqual(guesses.map((value) => Number(value.toFixed(9))), [104, 108, 118])
  // Distances from a truth of 110 are 6, 2 and 8; the three pairs lie 4, 10 and 14 apart. The miss is 16 / 3 - 28 / 6.
  assert.ok(Math.abs(crps({ sorted: guesses, truth: 110 }) - (16 / 3 - 28 / 6)) < 1e-9)
  assert.equal(crps({ sorted: [3], truth: 5 }), 2, 'one figure: its distance')
  assert.deepEqual([holds({ sorted: guesses, truth: 118 }), holds({ sorted: guesses, truth: 119 })], [true, false])
  assert.deepEqual(ranged({ now: 1, pace: 0, years: 20, moves: [{ change: 1, years: 10 }] }), [1 + Math.SQRT2], 'a shorter record is scaled by its own length')
  assert.deepEqual([1, 1.95, 2.01].map((cloud) => ranges({ miss: { ...miss, cloud: cloud } })), ['wins', 'level', 'loses'])
  assert.equal(ranges({ miss: { ...miss, peer: { cloud: 0.9, inside: 0.8 } } }), 'loses', 'the better of the two ranges is the one to beat')
  assert.equal(hits({ cases: cases([0.2, 0.9, 0.5], [true, true, false]), cut: 2 }), 1)

  const history = read<History>('history')
  const replay = read<Replay>('replay')
  const rivals = read<Rivals>('rival')
  assert.deepEqual(Object.keys(replay.starts), ['1980', '1990', '2000'], 'the published starts')

  for (const score of Object.values(replay.starts)) {
    const start = loadSetup({ from: score.from }).start
    const civil = (iso3: string, year: number): number => valueOf({ history: history, iso3: iso3, name: 'civil', year: year }) ?? 0
    const years = Array.from({ length: score.to - score.from }, (_, k) => score.from + 1 + k)

    // What came is the record: every state at peace is there once, with the year its first conflict began.
    const calm = start.countries.filter((country) => country.since === undefined && civil(country.iso3, score.from) === 0)
    assert.deepEqual(score.risk.map((risk) => risk.iso3).sort(), calm.map((country) => country.iso3).sort(), `${score.from}: states at peace`)
    for (const risk of score.risk) assert.equal(risk.began, years.find((year) => civil(risk.iso3, year) > 0) ?? null, `${score.from}: ${risk.name}`)

    // The scores of the first view follow from the chances and the record.
    const scored = score.risk.map((risk: Risk) => ({ chance: risk.chance, happened: risk.began !== null }))
    near(auc({ cases: scored }), score.conflict.auc.engine, `${score.from}: AUC`)
    near(brier({ cases: scored }), score.conflict.brier.engine, `${score.from}: Brier`)
    near(scored.reduce((sum, entry) => sum + entry.chance, 0), score.conflict.expected, `${score.from}: expected`)
    const income = new Map(start.countries.map((country) => [country.iso3, country.gdp]))
    const { happened } = score.conflict
    assert.equal(happened, scored.filter((entry) => entry.happened).length)
    const first = (cut: number): number => [...score.risk].sort((a, b) => b.chance - a.chance || income.get(a.iso3)! - income.get(b.iso3)!).slice(0, cut).filter((risk) => risk.began !== null).length
    assert.equal(first(happened), score.conflict.top.engine, `${score.from}: as many countries as saw a conflict`)
    for (const { cut, engine } of score.conflict.cuts) assert.equal(first(cut), engine, `${score.from}: first ${cut}`)
    assert.ok(headline({ score: score }).startsWith(`Of the ${happened} countries`) && headline({ score: score }).includes(`in ${score.from}, ${first(happened)} saw a new conflict by 2025`))

    // Each version of the formula gives each country its published chance from the values of the start alone, and its scores follow from those chances.
    const forms = rivals[score.from], span = 2025 - score.from, { rival, lead, faced, form: which, tried } = score.conflict
    for (const formula of [forms.yearly, forms.whole, ...Object.values(forms.tried)]) if (formula !== null) for (const country of start.countries) {
      const people = country.ages.reduce((sum, value) => sum + value, 0) * 1000
      const fought = mean(Array.from({ length: 20 }, (_, k) => Number(civil(country.iso3, score.from - k) > 0)))
      const { income: byIncome, size, fought: byPast, open } = formula.weights
      const within = 1 / (1 + Math.exp(-(formula.base + byIncome * (Math.log(country.gdp) - 9) + size * (Math.log(Math.min(1e8, people)) - 16) + byPast * fought + open * (country.libdem - 0.4))))
      assert.ok(Math.abs(1 - (1 - within) ** (span / formula.window) - formula.chances[country.iso3]) < 0.003, `${score.from}: the formula for ${country.name}`)
    }
    // One learns from single years, the other from whole spans that end by the start, where the record holds any.
    assert.ok(forms.yearly.window === 1 && (forms.whole === null ? score.from - span < 1950 : forms.whole.window === span && forms.whole.since + span <= score.from), `${score.from}: what the formula was fitted on`)
    assert.deepEqual(faced.map((entry) => entry.id), forms.whole === null ? ['yearly'] : ['yearly', 'whole'])
    const chancesOf = (chances: Record<string, number>): { chance: number; happened: boolean }[] => score.risk.map((risk) => ({ chance: chances[risk.iso3], happened: risk.began !== null }))
    for (const entry of faced) {
      const { chances } = forms[entry.id]!
      near(auc({ cases: chancesOf(chances) }), entry.auc, `${score.from}: AUC of the formula`)
      near(brier({ cases: chancesOf(chances) }), entry.brier, `${score.from}: Brier of the formula`)
      assert.equal([...score.risk].sort((a, b) => chances[b.iso3] - chances[a.iso3]).slice(0, happened).filter((risk) => risk.began !== null).length, entry.top, `${score.from}: the formula’s first countries`)
      assert.ok(Math.abs(entry.lead.top.gain - (score.conflict.top.engine - entry.top) / happened) < 2e-4 && Math.abs(entry.lead.auc.gain - (score.conflict.auc.engine - entry.auc)) < 2e-4 && Math.abs(entry.lead.brier.gain - (entry.brier - score.conflict.brier.engine)) < 2e-4, `${score.from}: the lead`)
      for (const { gain, low, high } of [entry.lead.top, entry.lead.auc, entry.lead.brier]) assert.ok(low <= gain && gain <= high, `${score.from}: the range holds the lead`)
    }
    // The engine meets the better of the two on every score, and every version tried is scored.
    assert.deepEqual([rival.top, rival.auc, rival.brier], [Math.max(...faced.map((entry) => entry.top)), Math.max(...faced.map((entry) => entry.auc)), Math.min(...faced.map((entry) => entry.brier))], `${score.from}: the stronger formula`)
    for (const id of ['top', 'auc', 'brier'] as const) assert.deepEqual(lead[id], faced.find((entry) => entry.id === which[id])!.lead[id])
    assert.deepEqual(tried.map((entry) => entry.name), Object.keys(forms.tried))
    for (const entry of tried) near(brier({ cases: chancesOf(forms.tried[entry.name].chances) }), entry.brier, `${score.from}: ${entry.name}`)

    // The simple forecasts added up over the countries, for the world, and the counts that go on as before, worked out again from the record alone.
    const valued = (iso3: string, name: string, year: number): number => valueOf({ history: history, iso3: iso3, name: name, year: year })!
    const [crowd, lives] = (['people', 'life'] as const).map((id) => score.totals.find((total) => total.id === id)!.rules as Record<Rule, number>), last = lastMeasured({ id: 'pop' })
    const grown = start.countries.map(({ iso3 }) => { const now = valued(iso3, 'pop', score.from), before = valueOf({ history: history, iso3: iso3, name: 'pop', year: score.from - 20 }); return { now: now, then: now * (now / before!) ** ((last - score.from) / 20), life: valued(iso3, 'life', score.from), lived: valued(iso3, 'life', score.from) + ((valued(iso3, 'life', score.from) - valued(iso3, 'life', score.from - 20)) * (last - score.from)) / 20 } })
    const whole = (of: (row: (typeof grown)[number]) => number): number => grown.reduce((sum, row) => sum + of(row), 0)
    near(crowd.still, whole((row) => row.now) / 1e9, `${score.from}: people if nothing changes`)
    near(crowd.trend, whole((row) => row.then) / 1e9, `${score.from}: people if the trend goes on`)
    near(lives.still, whole((row) => row.now * row.life) / whole((row) => row.now), `${score.from}: life expectancy if nothing changes`)
    near(lives.trend, whole((row) => row.then * row.lived) / whole((row) => row.then), `${score.from}: life expectancy if the trend goes on`)
    near(score.totals.find((total) => total.id === 'states')!.rate!, (history.began.filter(([year]) => year > score.from - 20 && year <= score.from).length * span) / 20, `${score.from}: fights as often as before`)

    // "Nothing changes" and "the typical pace", without and with its range, worked out again from the record alone.
    for (const id of ['life', 'pop', 'libdem'] as const) {
      const f = (value: number): number => (quantities.find((entry) => entry.id === id)!.log ? Math.log(value) : value)
      const misses = start.countries.flatMap(({ iso3 }) => {
        const last = lastMeasured({ id: id })
        const now = valueOf({ history: history, iso3: iso3, name: id, year: score.from })
        const then = [last, last - 1, last - 2, last - 3].map((year) => valueOf({ history: history, iso3: iso3, name: id, year: year })).find((value) => value !== null) ?? null
        return now === null || then === null ? [] : [Math.abs(f(now) - f(then))]
      })
      near(mean(misses), score.quantities.find((miss) => miss.id === id)!.still, `${score.from}: ${id}, nothing changes`)
      const known = (iso3: string, year: number): number | null => { const value = valueOf({ history: history, iso3: iso3, name: id, year: year }); return value === null ? null : f(value) }
      const moves = start.countries.flatMap(({ iso3 }) => {
        const now = known(iso3, score.from), [far, close] = [known(iso3, score.from - 20), known(iso3, score.from - 10)]
        return now === null ? [] : far !== null ? [(now - far) / 20] : close !== null ? [(now - close) / 10] : []
      }).sort((a, b) => a - b)
      const pace = moves[Math.floor(moves.length / 2)]
      const paced = start.countries.flatMap(({ iso3 }) => {
        const last = lastMeasured({ id: id }), now = known(iso3, score.from)
        const until = [last, last - 1, last - 2, last - 3].find((year) => known(iso3, year) !== null)
        if (now === null || until === undefined) return []
        const guess = now + pace * (until - score.from)
        return [Math.abs((id === 'libdem' ? Math.min(1, Math.max(0, guess)) : guess) - known(iso3, until)!)]
      })
      near(mean(paced), score.quantities.find((miss) => miss.id === id)!.pace, `${score.from}: ${id}, the typical pace`)
      const drift = id === 'libdem' ? 0 : pace
      const strayed = start.countries.flatMap(({ iso3 }) => {
        const now = known(iso3, score.from), [far, close] = [known(iso3, score.from - 20), known(iso3, score.from - 10)]
        return now === null ? [] : far !== null ? [(now - far - 20 * drift) / Math.sqrt(20)] : close !== null ? [(now - close - 10 * drift) / Math.sqrt(10)] : []
      })
      const clouds = start.countries.flatMap(({ iso3 }) => {
        const last = lastMeasured({ id: id }), now = known(iso3, score.from)
        const until = [last, last - 1, last - 2, last - 3].find((year) => known(iso3, year) !== null)
        if (now === null || until === undefined) return []
        const years = until - score.from
        const cloud = strayed.map((value) => now + drift * years + value * Math.sqrt(years)).map((value) => (id === 'libdem' ? Math.min(1, Math.max(0, value)) : value)).sort((a, b) => a - b)
        return [{ sorted: cloud, truth: known(iso3, until)! }]
      })
      const { rival: simple } = score.quantities.find((miss) => miss.id === id)!
      near(mean(clouds.map((entry) => crps(entry))), simple.cloud, `${score.from}: ${id}, the typical pace with a range`)
      near(mean(clouds.map((entry) => Number(holds(entry)))), simple.inside, `${score.from}: ${id}, how often that range held the truth`)

      // "The pace of its peers": a line by least squares through the 20 years before the start, from the start on, one step a year.
      const seen = start.countries.flatMap(({ iso3 }) => {
        const now = known(iso3, score.from), back = known(iso3, score.from - 20) !== null ? 20 : 10, before = known(iso3, score.from - back)
        return now === null || before === null ? [] : [{ x: before, y: (now - before) / back, back: back }]
      })
      const [mx, my] = [mean(seen.map((row) => row.x)), mean(seen.map((row) => row.y))]
      const slope = seen.reduce((sum, row) => sum + (row.x - mx) * (row.y - my), 0) / seen.reduce((sum, row) => sum + (row.x - mx) ** 2, 0), base = my - slope * mx
      const kept01 = (value: number): number => (id === 'libdem' ? Math.min(1, Math.max(0, value)) : value)
      const peers = start.countries.flatMap(({ iso3 }) => {
        const last = lastMeasured({ id: id }), now = known(iso3, score.from)
        const until = [last, last - 1, last - 2, last - 3].find((year) => known(iso3, year) !== null)
        if (now === null || until === undefined) return []
        let guess = now
        for (let year = score.from; year < until; year++) guess = kept01(guess + base + slope * guess)
        const cloud = seen.map((row) => kept01(guess + row.back * (row.y - base - slope * row.x) * Math.sqrt((until - score.from) / row.back))).sort((a, b) => a - b)
        return [{ miss: Math.abs(guess - known(iso3, until)!), sorted: cloud, truth: known(iso3, until)! }]
      })
      const line = score.quantities.find((miss) => miss.id === id)!
      near(mean(peers.map((entry) => entry.miss)), line.peers, `${score.from}: ${id}, the pace of its peers`)
      near(mean(peers.map((entry) => crps(entry))), line.peer.cloud, `${score.from}: ${id}, the pace of its peers with a range`)
      near(mean(peers.map((entry) => Number(holds(entry)))), line.peer.inside, `${score.from}: ${id}, how often that range held the truth`)
    }
  }

  // Every lost row is named, and a file where the engine did badly says so by itself.
  const scores = Object.values(replay.starts)
  const words = lost({ scores: scores })
  for (const { id, name } of quantities) {
    const beaten = scores.some((score) => score.quantities.some((miss) => miss.id === id && against({ miss: miss }) !== 'wins'))
    assert.equal(words.includes(name.toLowerCase()), beaten, name)
  }
  assert.equal(words.includes('“The typical pace” beats it'), scores.some((score) => score.quantities.some((miss) => bestOf({ miss: miss }).id === 'pace' && miss.pace < miss.engine)), 'the typical pace is named where it wins')
  const every = scores.flatMap((score) => score.quantities)
  const told = outranged({ scores: scores })
  assert.ok(told.startsWith(`The engine wins ${every.filter((miss) => ranges({ miss: miss }) === 'wins').length} times out of ${every.length} and loses ${every.filter((miss) => ranges({ miss: miss }) === 'loses').length}`), 'losses are counted beside wins')
  assert.match(without({ scores: scores }), /AI, technologies, hazards, traded goods, the country files\. It runs 25 to 45 years, the futures 75\./)
  const last = scores[scores.length - 1]
  const behind = { gain: -0.1, low: -0.2, high: 0.1, behind: 0.8 }
  const poor = { ...last, conflict: { ...last.conflict, top: { engine: 0, past: 10, poor: 9 }, lead: { top: behind, auc: behind, brier: { ...behind, gain: 0.1 } } }, totals: last.totals.map((total) => ({ ...total, truth: total.high * 2 })) }
  assert.match(headline({ score: poor }), /none saw a new conflict/)
  assert.ok(beside({ score: poor }).includes(`gets ${last.conflict.rival.top} right`))
  assert.match(established({ score: poor }), /^The engine’s lead on the size of the chances is not established\. The engine does no better on these \d+ and on the order of all \d+ countries\.$/)
  assert.match(totalled({ scores: [poor] }), /^At the end of the runs (\d+) of \1 counts of violence lay outside their range, where \d+ would be right, and (\d+) of the \2 other totals, .*\(too low\)/)

  // What the simple forecasts say of the world is counted from the totals, rule by rule.
  const world = summed({ scores: scores }), rows = (test: (row: (typeof world)[number]) => boolean): number => world.filter(test).length
  assert.ok(world.length >= 6 * scores.length)
  // Energy that went from 50 to 100 in 20 years goes to 141 in ten more, a share of power from 30 to 40 goes to 45. A total with these two rules alone is counted for them only.
  const energy = alone({ before: 50, now: 100, back: 20, ahead: 10, log: true }), clean = alone({ before: 30, now: 40, back: 20, ahead: 10, log: false })
  assert.deepEqual([energy.still, Math.round(energy.trend), clean.still, clean.trend], [100, 141, 40, 45])
  const bare = { ...last, totals: [{ id: 'energy', name: 'Energy', unit: '', truth: 150, low: 90, middle: 120, high: 130, rules: energy }] }
  assert.match(added({ scores: [bare] }), /, 1 times\. Closer than the engine: “the trend goes on” in 1 and “nothing changes” in 0\. The engine is closer than each of them in 0\./)
  for (const text of [`“the pace of its peers” in ${rows((row) => row.rules.peers! < row.engine)}`, `“the trend goes on” in ${rows((row) => row.rules.trend! < row.engine)}`, `closer than each of them in ${rows((row) => Object.values(row.rules).every((miss) => miss > row.engine))}.`]) assert.ok(added({ scores: scores }).includes(text), text)
  const best = Math.min(last.conflict.rival.brier, ...last.conflict.tried.map((entry) => entry.brier))
  assert.ok(versions({ scores: scores }).includes(`From 2000 the best version scores ${best.toFixed(3)}`), versions({ scores: scores }))

  // The file was written by the committed engine with the committed inputs.
  const setup = loadSetup({ from: 2000 })
  const runs = last.first.people.map((_, seed) => century({ setup: setup, seed: seed, to: 2025, quiet: true }))
  assert.deepEqual(firstOf({ runs: runs }), last.first, 'replay.json is older than the engine or its inputs: run scripts/century/replay.ts --write again')
})

/** A made-up world of two countries: level and yearly change by hand. */
const flat = (value: number, years: number): number[] => Array.from({ length: years }, () => value)

test('Seven starts, the whole path, the United Nations on like terms, the shifts and the map', () => {
  // A line through three countries: each year they gain 1 less a tenth of where they stood, and the last strays by 0.3 a year.
  const exact = [0, 10, 20].map((before) => ({ before: before, change: 20 * (1 - 0.1 * before), years: 20 }))
  const line = lineOf({ trails: exact })
  near(line.base, 1, 'intercept')
  near(line.slope, -0.1, 'slope')
  assert.ok(line.strays.every((stray) => Math.abs(stray.change) < 1e-9))
  // From 0, two steps lead to 1 and to 1.9. A stray of 6 over 20 years is 6 × √(5 / 20) = 3 over five.
  near(lined({ line: line, now: 0, years: 2, bounded: (value) => value }).middle, 1.9, 'two years on')
  const strayed = lined({ line: { base: 0, slope: 0, strays: [{ change: 6, years: 20 }, { change: -2, years: 20 }] }, now: 10, years: 5, bounded: (value) => Math.min(12, value) })
  assert.deepEqual([strayed.middle, strayed.sorted], [10, [9, 12]], 'the range grows with the square root of time and stops at the bound')

  assert.deepEqual([1990, 2000, 2005, 2020, 2030].map((year) => pointAt({ points: [[2000, 10], [2010, 20], [2020, 40]], year: year })), [0, 10, 15, 40, 60], 'between the printed years and beyond them')

  // A path: the start does not count. Inside, below, above, and on the edge.
  const path: Path = { id: 'conflict', name: 'Countries', unit: '', low: [10, 9, 9, 9, 9], middle: [10, 11, 12, 13, 14], high: [10, 12, 13, 14, 15], truth: [10, 11, 8, 17, 15] }
  assert.deepEqual(walked({ path: path }), { years: 4, inside: 2, below: 1, above: 1, miss: 9 / 4, still: 15 / 4 })

  // Three years counted by hand in a made-up record: a conflict that begins, one that goes on, a coup, a famine, a fight that becomes a war.
  const made: History = {
    from: 2000, began: [[2001, 'AAA-BBB'], [2004, 'AAA-BBB']], wars: [[2003, 'AAA-BBB']],
    countries: {
      AAA: { civil: [0, 0, 1, 2, 0], coups: [1, 0, 0, 1, 0], pop: flat(10, 5), gdp: flat(100, 5), co2: [1, 1, 1, 1, 1] },
      BBB: { civil: [1, 1, 1, 0, 0], coups: flat(0, 5), pop: flat(10, 5), gdp: [100, 100, 100, 200, 100], co2: [1, 1, 1, 2, 1] },
    },
  }
  const counted = recordedIn({ history: made, famines: { last: 2004, began: [['AAA', 2002, 2003, 2e5], ['BBB', 2000, 2001, 2e5]] }, first: 2001, base: 2000 })
  assert.deepEqual({ ...counted, growth: Number(counted.growth.toFixed(4)) }, { 'active 1': 1, 'active 2': 2, 'active 3': 1, start: 1, coup: 1, famine: 1, fights: 1, wars: 1, growth: Number((100 * Math.log(1.5) / 3).toFixed(4)), carbon: 50 })

  const files = [read<Replay>('replay'), read<Replay>('fresh')], scores = files.flatMap((replay) => Object.values(replay.starts)).sort((a, b) => a.from - b.from)
  assert.deepEqual(scores.map((score) => score.from), [1980, 1985, 1990, 1995, 2000, 2005, 2010], 'every start can be run from the repository')
  const history = read<History>('history'), famines = read<Famines>('famines')
  for (const score of scores) {
    const { countries } = loadSetup({ from: score.from }).start
    const conflict = score.paths.find((entry) => entry.id === 'conflict')!
    assert.deepEqual(conflict.truth, Array.from({ length: score.to - score.from + 1 }, (_, k) => countries.filter(({ iso3 }) => (valueOf({ history: history, iso3: iso3, name: 'civil', year: score.from + k }) ?? 0) > 0).length), `${score.from}: the record of the path`)
    for (const { id, low, middle, high, truth } of score.paths) assert.ok([low, middle, high].every((side) => side.length === truth.length) && middle.every((value, k) => low[k] <= value && value <= high[k]), `${score.from}: ${id}`)
    // The last year of the path is the row of the totals.
    const now = score.totals.find((total) => total.id === 'now')!
    assert.deepEqual([conflict.low.at(-1), conflict.middle.at(-1), conflict.high.at(-1), conflict.truth.at(-1), conflict.truth[0]], [now.low, now.middle, now.high, now.truth, now.start])
    // A range that holds the last year and few others says so.
    const went = walked({ path: conflict }), told = followed({ score: score })
    assert.ok(told.includes(`${went.inside} of ${went.years}`), `${score.from}: ${told}`)
    assert.deepEqual(score.soon.map((row) => row.id), [...soonIds])
    const truth = recordedIn({ history: history, famines: famines, first: score.from + 1, base: score.from })
    for (const row of score.soon) near(row.truth, truth[row.id], `${score.from}: ${row.id} in the first three years`)
  }
  assert.ok(kept({ scores: scores }).length > 40)
  // The same count of a future as of the record: the countries in conflict and the conflicts that begin.
  const run = century({ setup: loadSetup({ from: 2000 }), seed: 3, to: 2003, quiet: true }), three = countedIn({ run: run, first: 2001, base: 2000 }), n = run.ids.length
  const civil = (k: number): number => run.ids.filter((_, i) => run.series.civil[k * n + i] > 0).length
  assert.deepEqual([three['active 1'], three['active 2'], three['active 3']], [civil(1), civil(2), civil(3)])

  // The United Nations of a made-up 2000: 6 billion becoming 9, and 60 years becoming 70, both by 2050. From the record of that year they are moved by a ratio and by a difference.
  const setup = loadSetup({ from: 2000 }), runs = [0, 1, 2].map((seed) => century({ setup: setup, seed: seed, to: 2025, quiet: true }))
  const un: UnThen = { start: 2000, own: { people: [[2000.5, 6], [2050.5, 9]], life: [[2000.5, 60], [2050.5, 70]], births: null, child: null } }
  const again: Score = scoreOf({ start: setup.start, runs: runs, history: history, rival: read<Rivals>('rival')[2000], to: 2025, past: {}, un: un, famines: famines, takeovers: { last: 2020, won: [[1999, 'AAA'], [2004, 'AAA'], [2020, 'BBB']] }, energy: energy, outside: outsideOf({ setup: setup }) })
  // Of three takeovers, made up as well, one came before the start. Of those of the runs, only the years up to 2020 count.
  const { came, expected, until: last } = again.takeovers
  assert.deepEqual([came, last], [2, 2020])
  near(expected, mean(runs.map((run) => run.events.filter((event) => event.type === 'conflict-end' && event.detail === 'rebel victory' && event.year <= 2020).length)), 'takeovers of the runs')
  const [people, life] = ['people', 'life'].map((id) => again.totals.find((total) => total.id === id)!)
  const until = (id: 'pop' | 'life'): number => Math.min(2025, lastMeasured({ id: id })) - 2000
  near(people.printed!, 6 + (3 * until('pop')) / 50, 'the printed figure')
  near(people.un!, (people.start! * people.printed!) / 6, 'people: today’s figure for 2000, times the change they expected')
  near(life.un!, life.start! + (10 * until('life')) / 50, 'life: today’s figure for 2000, plus the years they expected')
  assert.equal(again.totals.find((total) => total.id === 'births')!.un, undefined, 'nothing is made up where they printed nothing')
  // The committed figure of 2000: their own first figures were 6.06 billion people and 65 years.
  const real = scores.find((score) => score.from === 2000)!.totals, of = (id: string): (typeof real)[number] => real.find((total) => total.id === id)!
  assert.ok(of('people').un! > of('people').printed! && of('life').un! > of('life').printed!, 'today’s figures for 2000 are higher than theirs were')

  // A shift helps when later years come closer without the start it helped most. On made-up parts, then on the committed ones.
  const parts = (from: number, factor: number): Score => {
    const part = (id: string, by: number): NonNullable<Score['parts']>[number] => ({ id: id, runs: 1, misses: Object.fromEntries(quantities.map((entry) => [entry.id, { engine: by, cloud: by, inside: 0.5 }])) as NonNullable<Score['parts']>[number]['misses'], conflict: by, war: by, totals: {}, held: { violence: 2, rest: 3 } })
    return { ...scores[0], from: from, parts: ['none', 'widths', ...shiftsOf({ scores: [] }).map((shift) => shift.id), 'all'].map((id) => part(id, id === 'none' || id === 'widths' ? 1 : factor)) }
  }
  assert.ok(shiftsOf({ scores: [parts(1990, 0.9), parts(2000, 0.9), parts(2010, 0.8)] }).every((shift) => shift.passes), 'ten in a hundred closer from every start')
  assert.ok(shiftsOf({ scores: [parts(1990, 1), parts(2000, 1), parts(2010, 0.5)] }).every((shift) => !shift.passes && shift.all < -0.1), 'closer from one start only')
  const shifts = shiftsOf({ scores: scores })
  assert.ok(shifts.length > 3 && shifts.every((shift) => shift.starts.length >= 4))
  assert.deepEqual(shifts.filter((shift) => shift.passes).map((shift) => shift.name), [], 'a shift learned from past starts now helps later ones: decide on it again (tune.ts, engine.md section 13)')
  // The levels of coups and of fights between states are set on the record of each start, not on a miss.
  const tuned = read<Record<string, { lean: Record<string, number> }>>('tuned')
  for (const [from, { lean }] of Object.entries(tuned)) for (const [id, value] of Object.entries(lean)) assert.ok(value === 0 || ['coup', 'between', 'afar'].includes(id), `${from}: a shift of ${id} is used`)
  assert.equal(caught({ total: { id: 'x', name: 'x', unit: '', truth: 3, low: 1, middle: 2, high: 3 } }), true)

  // The map: no name covers another country, another name or a dot, whatever countries are named.
  const map = atlas(), lands = new Map([['Russia', '643'], ['Kazakhstan', '398'], ['Georgia', '268'], ['Syria', '760'], ['Libya', '434'], ['Ukraine', '804'], ['Haiti', '332'], ['Jordan', '400'], ['Malaysia', '458'], ['Mali', '466']])
  const places: Record<string, [number, number]> = { Georgia: [43.5, 42], Syria: [38.5, 35], Libya: [18, 27], Ukraine: [31, 49], Haiti: [-72.5, 19], Jordan: [36.5, 31], Malaysia: [102, 4], Mali: [-2, 17] }
  const spots = Object.entries(places).map(([name, at]) => ({ id: name, text: `${name} 34%`, at: map.spotOf(at), code: lands.get(name)! })), dots = spots.map((spot) => spot.at)
  const apart = (a: Box, b: Box): boolean => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
  for (const { letter, height: tall, dot, longest, least, most } of [{ letter: 9.4, height: 20, dot: 7, longest: 190, least: 7, most: Infinity }, { letter: 17, height: 34, dot: 10, longest: 300, least: 4, most: 6 }]) {
    const labels = placed({ spots: spots, dots: dots, letter: letter, line: tall, dot: dot, longest: longest, landAt: map.landAt, most: most })
    assert.ok(labels.length >= least, `${labels.length} names on the map`)
    for (const { id, box } of labels) {
      assert.ok(box.left >= edge && box.right <= width && box.top >= 0 && box.bottom <= height, `${id} stays on the map`)
      for (const point of pointsOf({ box: box })) assert.ok([null, lands.get(id)].includes(map.landAt(point)), `${id} stands over another country`)
      assert.ok(labels.every((other) => other.id === id || apart(box, other.box)) && dots.every(([x, y]) => x + dot <= box.left || x - dot >= box.right || y + dot <= box.top || y - dot >= box.bottom), `${id} covers a name or a dot`)
    }
  }
})

test('No line with two numbers beats the engine by much, and the income of the world stays in sight of what came', () => {
  const history = read<History>('history'), rivals = read<Rivals>('rival'), famines = read<Famines>('famines')
  const scored = ({ from, count }: { from: number; count: number }): Score => {
    const setup = loadSetup({ from: from }), runs = Array.from({ length: count }, (_, seed) => century({ setup: setup, seed: seed, to: 2025, quiet: true }))
    return scoreOf({ start: setup.start, runs: runs, history: history, rival: rivals[from], to: 2025, past: setup.pairs.past[from] ?? {}, famines: famines, takeovers: setup.pairs.takeovers, energy: energy, outside: outsideOf({ setup: setup }) })
  }
  // The most the engine may miss by, over the best of the simple rules. The guide says why it stays behind on child deaths, carbon and democracy (section 13).
  const most: Record<string, number> = { gdp: 1, life: 1, fertility: 1.05, pop: 1, child: 1.1, co2: 1.15, libdem: 1.1 }
  const late = scored({ from: 2000, count: 60 })
  for (const miss of late.quantities) {
    const best = miss[bestOf({ miss: miss }).id]!
    assert.ok(miss.engine <= most[miss.id] * best, `${miss.id} from 2000: the engine misses by ${miss.engine.toFixed(3)}, the best simple rule by ${best.toFixed(3)}`)
  }
  for (const from of [1980, 1990]) {
    const world = scored({ from: from, count: 30 }).totals.find((total) => total.id === 'income')!
    assert.ok(world.middle > 0.75 * world.truth && world.middle < 1.25 * world.truth, `${from}: $${world.middle} a person expected, $${world.truth} came`)
  }
})
