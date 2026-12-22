import { useState } from 'react'
import { sortRows, type Order } from '../model/rank-order.ts'
import './ranking.css'
export function useRanking(field = 'value', initialAscending = false) {
  const [order, set] = useState<Order>({ field, ascending: initialAscending })
  function heading(column: string, label: string, alphabetical = false) {
    const active = column === order.field
    const ascending = active ? !order.ascending : alphabetical
    const action = 'Sort ' + (ascending ? 'ascending' : 'descending')
    return (
      <button
        type="button"
        className="order-heading"
        aria-pressed={active}
        title={action}
        aria-label={
          label +
          (active ? ', sorted ' + (order.ascending ? 'ascending' : 'descending') : '') +
          ', ' +
          action.toLowerCase()
        }
        onClick={(event) => {
          // A table's header stays mounted so keyboard focus and horizontal
          // position survive sorting. Bring the new top row into view.
          const holder = event.currentTarget.closest('table')?.parentElement
          if (holder instanceof HTMLDivElement) holder.scrollTop = 0
          set({ field: column, ascending })
        }}
      >
        {label}
        {active && <i aria-hidden="true">{order.ascending ? '↑' : '↓'}</i>}
      </button>
    )
  }
  function sort<T>(rows: readonly T[], values: Partial<Record<string, (r: T) => string | number | undefined | null>>) {
    const value = values[order.field]
    return value ? sortRows({ rows, value, ascending: order.ascending }) : rows
  }
  return { heading, sort, set, key: order.field + order.ascending }
}
