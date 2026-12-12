import { useState, type FormEvent } from 'react'
import {
  calendar,
  isGrain,
  keys,
  products,
  reference,
  adaptive,
  type World,
  type Rules,
  type Shock,
  type Plan,
  type Product,
  type Change,
} from '../../simulation/types.ts'
import { changeName, placeName, signed, dates } from '../../simulation/readings.ts'
import { expand, regionFor, type Setup } from '../../simulation/editions.ts'
const kinds: Change[] = ['exports', 'production', 'demand']
function choices({ world, market, kind }: { world: World; market: Product; kind: Change }) {
  return Object.values(world.books[market].nodes)
    .filter((n) => (kind === 'exports' ? n.exports : kind === 'production' ? n.harvest : n.use))
    .sort((a, b) => placeName(world, a.iso).localeCompare(placeName(world, b.iso), 'en'))
}
function available({ world, shock, prefer }: { world: World; shock: Shock; prefer?: string }): Shock {
  const key = shock.key
  const kind = isGrain(key) ? shock.kind : 'exports'
  const ids = choices({ world, market: key, kind })
  const wanted = regionFor({ market: key, focus: prefer ?? shock.iso })
  const iso = wanted === 'ALL' || ids.some((p) => p.iso === wanted) ? wanted : [...ids].sort((a, b) => b.exports - a.exports)[0].iso
  return { ...shock, kind, iso, pct: kind === 'exports' ? -Math.abs(shock.pct) : shock.pct }
}
export function Editor({
  world,
  setup,
  edit,
  save,
  close,
}: {
  world: World
  setup: Setup
  edit: number
  save: (p: Plan, selected?: Shock) => void
  close: () => void
}) {
  const { plan, market, year, focus } = setup
  const [error, setError] = useState('')
  const [index, select] = useState(edit)
  const fresh = () =>
    available({ world, shock: { key: market, iso: focus, kind: 'exports', start: year, end: Math.min(2050, year + 1), pct: -25 } })
  const [draft, setDraft] = useState(plan.shocks[edit] ?? fresh)
  const [pending, setPending] = useState<Plan>(plan)
  const options = choices({ world, market: draft.key, kind: draft.kind })
  const update = (patch: Partial<Shock>) => {
    setDraft(available({ world, shock: { ...draft, ...patch } }))
    setError('')
  }
  const change = (patch: Partial<Rules>) => setPending({ ...pending, rules: { ...pending.rules, ...patch } })
  function validated(next: Plan) {
    try {
      expand({ plan: next, world })
      setError('')
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Check changes')
      return false
    }
  }
  function choose(i: number, list = pending.shocks) {
    select(i)
    setDraft(list[i] ?? fresh())
    setError('')
  }
  function commit(e: FormEvent) {
    e.preventDefault()
    if (!Number.isInteger(draft.pct)) return setError('Use a whole percentage.')
    const shocks = pending.shocks.slice()
    if (index === -1) shocks.push(draft)
    else shocks[index] = draft
    const next = { ...pending, shocks }
    if (validated(next)) {
      setPending(next)
      choose(-1, shocks)
    }
  }
  function remove(i: number) {
    const shocks = pending.shocks.filter((_, idx) => idx !== i)
    setPending({ ...pending, shocks })
    choose(-1, shocks)
  }
  const dirty = JSON.stringify(draft) !== JSON.stringify(pending.shocks[index] ?? fresh())
  function run() {
    const next = { ...pending, shocks: pending.shocks.slice() }
    if (dirty) next.shocks[index === -1 ? next.shocks.length : index] = draft
    if (validated(next)) save(next, dirty ? draft : next.shocks.find((s) => !plan.shocks.includes(s)))
  }
  const rules = pending.rules
  return (
    <div className="sim-editor">
      <div className="sim-line">
        <h2>Make a future</h2>
        <button onClick={close}>Cancel ×</button>
      </div>
      <div className="sim-columns">
        <div>
          <div className="sim-line">
            <h3>Assumptions · {pending.shocks.length}</h3>
            {pending.shocks.length > 0 && (
              <button
                className="sim-link"
                onClick={() => {
                  setPending({ ...pending, shocks: [] })
                  choose(-1, [])
                }}
              >
                Clear list
              </button>
            )}
          </div>
          {!pending.shocks.length && <p>No disruptions. Add a change below or run the response rules alone.</p>}
          <div className="script-changes">
            {pending.shocks.map((s, i) => (
              <div key={i} className={index === i ? 'selected' : ''}>
                <button onClick={() => choose(i)}>
                  <span>{dates(s)}</span>
                  <b>{placeName(world, s.iso)}</b>
                  <span>
                    {products[s.key][0]} · {changeName[s.kind]}
                  </span>
                  <b>{signed(s.pct)}</b>
                </button>
                <button aria-label={'Remove ' + placeName(world, s.iso) + ' ' + s.key + ' ' + s.start} onClick={() => remove(i)}>
                  ×
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={commit}>
            <div className="sim-line">
              <h3>{index === -1 ? 'Add a change' : 'Edit change ' + (index + 1)}</h3>
              {(dirty || index !== -1) && (
                <button type="button" onClick={() => choose(-1)}>
                  Discard edit
                </button>
              )}
            </div>
            <div className="sim-fields">
              <label>
                Product
                <select value={draft.key} onChange={(e) => update({ key: e.target.value as Product })}>
                  {keys.map((k) => (
                    <option key={k} value={k}>
                      {products[k][0]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Change to
                <select value={draft.kind} onChange={(e) => update({ kind: e.target.value as Change })}>
                  {kinds
                    .filter((k) => isGrain(draft.key) || k === 'exports')
                    .map((k) => (
                      <option key={k} value={k}>
                        {changeName[k]}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Place
                <select value={draft.iso} onChange={(e) => update({ iso: e.target.value })}>
                  <option value="ALL">All reporting areas</option>
                  {options.map((p) => (
                    <option key={p.iso} value={p.iso}>
                      {world.places[p.iso].name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {draft.kind === 'exports' ? 'Export change (−100 to −1%)' : 'Change (−100 to +100%)'}
                <input
                  type="number"
                  step={1}
                  required
                  min={-100}
                  max={draft.kind === 'exports' ? -1 : 100}
                  value={Number.isNaN(draft.pct) ? '' : draft.pct}
                  onChange={(e) => setDraft({ ...draft, pct: e.target.valueAsNumber })}
                />
              </label>
              <label>
                From
                <select value={draft.start} onChange={(e) => update({ start: +e.target.value, end: Math.max(draft.end, +e.target.value) })}>
                  {calendar.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
              <label>
                Through
                <select value={draft.end} onChange={(e) => update({ end: +e.target.value })}>
                  {calendar
                    .filter((y) => y >= draft.start)
                    .map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                </select>
              </label>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="sim-border" type="submit">
              {index === -1 ? 'Add to list +' : 'Update list'}
            </button>
          </form>
        </div>
        <div>
          <div className="sim-line">
            <h3>Response</h3>
            <div className="preset">
              <button type="button" onClick={() => change(reference)}>
                Fixed contracts
              </button>
              <button type="button" onClick={() => change(adaptive)}>
                Adapt
              </button>
            </div>
          </div>
          <div className="sim-rules">
            <label>
              Who gets grain first?
              <select value={rules.priority} onChange={(e) => change({ priority: e.target.value as Rules['priority'] })}>
                <option value="home">Domestic users</option>
                <option value="contracts">Export contracts</option>
              </select>
            </label>
            <label>
              When grain stocks fall below half their starting level
              <select value={rules.brake ?? 0} onChange={(e) => change({ brake: +e.target.value })}>
                <option value="0">Keep existing policy</option>
                <option value="0.5">Cut exports at least 50%</option>
                <option value="1">Stop exports for the year</option>
              </select>
            </label>
            <label>
              Accessible stocks per year
              <select value={rules.draw} onChange={(e) => change({ draw: +e.target.value })}>
                {[0, 0.25, 0.5, 0.75, 1].map((n) => (
                  <option key={n} value={n}>
                    {100 * n}%
                  </option>
                ))}
              </select>
            </label>
            <label>
              Extra sales per supplier
              <select value={rules.reroute} onChange={(e) => change({ reroute: +e.target.value })}>
                {[0, 0.05, 0.1, 0.2].map((n) => (
                  <option key={n} value={n}>
                    {n ? 'Up to ' + n * 100 + '% of exports' : 'None'}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Additional planting next year
              <select value={rules.sow} onChange={(e) => change({ sow: +e.target.value })}>
                {[0, 0.05, 0.1, 0.2].map((n) => (
                  <option key={n} value={n}>
                    {n ? 'Up to ' + n * 100 + '% of harvest' : 'None'}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Domestic grain use
              <select value={rules.nutrition} onChange={(e) => change({ nutrition: e.target.value as Rules['nutrition'] })}>
                <option value="fixed">Constant total</option>
                <option value="population">Constant per person · UN</option>
              </select>
            </label>
            <label>
              Harvest loss if urea imports stop
              <select value={rules.fertilizer} onChange={(e) => change({ fertilizer: +e.target.value })}>
                {[0, 0.05, 0.1, 0.2].map((n) => (
                  <option key={n} value={n}>
                    {n ? n * 100 + '% next year' : 'No assumed link'}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="sim-fine">
            These are assumptions. Extra grain sales require physical supply. Urea imports are measured in dollars and cover all uses. The
            optional yield loss scales with the share of those imports lost.
          </p>
          {error && <p className="sim-fine">{error}</p>}
          <div className="sim-line sim-confirm">
            <button className="sim-ink" onClick={run}>
              {dirty ? 'Include edit and run' : 'Run ' + pending.shocks.length + (pending.shocks.length === 1 ? ' change' : ' changes')} →
            </button>
            <button onClick={close}>Cancel</button>
          </div>
        </div>
      </div>
    </div>
  )
}
