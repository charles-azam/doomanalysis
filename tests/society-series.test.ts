import assert from 'node:assert/strict'
import test from 'node:test'
import { dateTicks } from '../src/model/society/figures.ts'

test('the date scale preserves both ends at every size and keeps close dates legible', () => {
  const cases = [
    [1981, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2021],
    [1975, 2000, 2020, 2026],
    [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024],
    [1965, 1980, 2000, 2025],
    [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2025.5],
  ]
  for (const dates of cases) {
    const ticks = dateTicks({
      dates,
      position: (y) => (100 * (y - dates[0])) / (dates.at(-1)! - dates[0]),
      text: (y) => (y === 2025.5 ? 'Jun 2026' : String(y)),
    })
    for (const [size, width] of [
      ['small', 11],
      ['medium', 18],
      ['large', 30],
    ] as const) {
      const displayed = ticks.filter((t) => t[size])
      assert.equal(displayed[0].date, dates[0])
      assert.equal(displayed.at(-1)?.date, dates.at(-1))
      assert.ok(displayed.length >= 3)
      for (let i = 1; i < displayed.length; i++) {
        const a = displayed[i - 1],
          b = displayed[i]
        assert.ok(((b.at - a.at) * width) / 100 >= 0.5 + (a.text.length + b.text.length) * 0.23)
      }
    }
  }
})
