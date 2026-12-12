import { load } from './data.ts'
import type { Markets } from './scenarios.ts'
import { replayReplacement, type Archive, type ReplacementRow, type Shipment } from './replacement.ts'

export const source = load<Archive>('replacement')
export const replay = replayReplacement(source)

/** Compare classifications with the same fitted parameters, never splice the two time series. */
export function revisionCheck() {
  const panel = {
    ...load<{ years: Record<number, Markets> }>('shipments-prior').years,
    2024: load<{ markets: Markets }>('shipments').markets,
  }
  const years: Archive['years'] = {}
  for (const [year, markets] of Object.entries(panel)) {
    years[Number(year)] = Object.fromEntries(Object.entries(markets).map(([code, market]) => [
      code, market.flows.map(([a,b,q]): Shipment => [a,b,q === null ? null : Math.round(q * 1000)]),
    ]))
  }
  return replayReplacement({ years, frozen: replay.fits })
}

export function evidence({ rows }: { rows: ReplacementRow[] }) {
  const header = [
    'sample','hs6','start','horizon','endpoint','declining_exporters','buyer','baseline_imports_kg',
    'affected_base_kg','affected_start_kg','initial_net_loss_kg','other_base_kg',
    'other_matched_base_kg','other_matched_end_kg','other_change_kg','offset_kg',
    'affected_matched_base_kg','affected_matched_end_kg','affected_gap_kg','combined_recovery',
    'unusual_unit_value','complete_path','zero_kg','constant_kg','scenario_kg','immediate_kg','fitted_kg','held_kg','repeat_kg',
  ]
  return [header.join(','), ...rows.map(r => [
    r.group, r.code, r.year, r.horizon, r.year + r.horizon - 1, r.suppliers.join(' '), r.buyer, r.baseline,
    r.first.prior, r.first.current, r.loss, r.available,
    r.other.prior || undefined, r.other.current || undefined, r.change, r.offset,
    r.direct.prior || undefined, r.direct.current || undefined, r.left, r.recovered === undefined ? undefined : Number(r.recovered),
    Number(r.unusual), Number(r.complete), r.estimates.zero, r.estimates.constant, r.estimates.scenario,
    r.estimates.immediate, r.estimates.fitted, r.estimates.held, r.estimates.repeat,
  ].join(','))].join('\n')
}
