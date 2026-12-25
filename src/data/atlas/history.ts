import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { historyStart, firstYear, lastYear, metrics, sourceFor, whr, type Economy, type Series } from './metrics.ts'
import observations from './observations.json' with { type: 'json' }
import totals from './totals.json' with { type: 'json' }
import { absolute, withTotals, type Supplement } from '../../model/atlas-units.ts'
import { displaySeries } from '../../model/atlas-present.ts'
import type { Coverage, SeriesFile } from '../../model/atlas-history.ts'

/** 1960–2014 by code, then by place. Read at build time only: the page loads one measure at a time. */
export type Archive = {
  firstYear: number
  lastYear: number
  releases: Record<string, string>
  series: Record<string, Record<string, Series>>
}
const recent = Object.fromEntries((observations.rows as unknown as Economy[]).map((row) => [row.id, row.series]))
const extra = totals.values as unknown as Supplement
const world = observations.world as Record<string, Series>
const size = lastYear - historyStart + 1
const early = firstYear - historyStart
const codes = metrics.map(([code]) => code as string)

export function readArchive({ path }: { path: string }) {
  return JSON.parse(gunzipSync(readFileSync(path)).toString()) as Archive
}

/** The published values, 1960 to the latest year. */
export function join({ archive }: { archive: Archive }) {
  function published({ id, code }: { id: string; code: string }): Series | undefined {
    const before = archive.series[code]?.[id]
    // Totals keep the year before the page's first one.
    const after = (id === 'WLD' ? world : recent[id])?.[code] ?? extra[id]?.[code]?.slice(1)
    if (!before && !after) return
    return [...(before ?? Array<null>(early).fill(null)), ...(after ?? Array<null>(size - early).fill(null))]
  }
  const pick = ({ id, list }: { id: string; list: string[] }) =>
    Object.fromEntries(
      list.flatMap((code) => {
        const series = published({ id, code })
        return series ? [[code, series] as const] : []
      }),
    )
  const inputs = Object.keys(totals.names)
  const rows = (observations.rows as unknown as Economy[]).map((row) => ({
    ...row,
    series: pick({ id: row.id, list: codes }),
  }))
  const supplement: Supplement = Object.fromEntries(
    ['WLD', ...rows.map((row) => row.id)].map((id) => [id, pick({ id, list: inputs })]),
  )
  const displayed = rows.map((row) =>
    withTotals({
      row: { ...row, series: displaySeries(row.series) },
      extra: Object.fromEntries(
        Object.entries(displaySeries(supplement[row.id])).map(([code, series]) => [code, [null, ...series]]),
      ),
      span: size,
    }),
  )
  return { rows, supplement, displayed, world: pick({ id: 'WLD', list: codes }) }
}
type Joined = ReturnType<typeof join>

/** Every measure the page can show: published rates, published totals and calculated totals. */
export const shown = [...new Set([...codes, ...Object.values(absolute).map((pair) => pair.code)])]

export function coverageOf({ displayed }: Pick<Joined, 'displayed'>): Coverage {
  return Object.fromEntries(
    shown.map((code) => {
      const values = displayed.flatMap((row) => row.series[code] ?? []).filter((v) => v != null)
      const places = Array.from({ length: early }, (_, i) => displayed.filter((r) => r.series[code]?.[i] != null).length)
      const start = places.findIndex((n) => n > 0)
      return [
        code,
        {
          from: start < 0 ? firstYear : historyStart + start,
          places: start < 0 ? [] : places.slice(start),
          low: Number(values.reduce((a, b) => Math.min(a, b)).toPrecision(10)),
          high: Number(values.reduce((a, b) => Math.max(a, b)).toPrecision(10)),
        },
      ]
    }),
  )
}

export function seriesFile({ code, archive, joined }: { code: string; archive: Archive; joined: Joined }): SeriesFile {
  const rate = codes.find((key) => key === code) ?? Object.keys(absolute).find((key) => absolute[key].code === code)!
  const pair = codes.includes(code) ? undefined : absolute[rate]
  const [, title, unit] = metrics.find(([key]) => key === rate)!
  const inputs = [...new Set((pair?.inputs ?? [code]).map((key) => key.replace(/^prior:/, '')))]
  const withheld: Record<string, number[]> = {}
  const values: Record<string, Series> = {}
  joined.rows.forEach((row, n) => {
    const series = joined.displayed[n].series[code]
    if (series?.some((v) => v != null)) values[row.id] = series.map((v) => (v == null ? null : Number(v.toPrecision(10))))
    for (const key of inputs) {
      const raw = row.series[key] ?? joined.supplement[row.id][key]
      const kept = raw && displaySeries({ [key]: raw })[key]
      raw?.forEach((v, i) => {
        if (v != null && kept![i] == null) (withheld[row.id] ??= []).push(historyStart + i)
      })
    }
  })
  const total = joined.world[code] ?? joined.supplement.WLD[code]
  return {
    code,
    title: pair?.label ?? title,
    unit: pair?.unit ?? unit,
    formula: pair?.formula,
    sources: code === 'WHR' ? [whr] : inputs.map((key) => sourceFor({ code: key })),
    release: archive.releases[inputs[0]],
    firstYear: historyStart,
    lastYear,
    withheld,
    world: total && displaySeries({ [code]: total })[code],
    values,
  }
}
