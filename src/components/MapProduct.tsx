import { useState, useRef, useMemo } from 'react'
import { headings, productPriority, productMatches, productName, long } from '../model/product-labels.ts'
import type { ProductAccount } from '../model/economy.ts'
import { amount } from '../model/atlas-present.ts'
import type { Direction } from '../model/product-routes.ts'
import { productYear } from '../model/trade-products.ts'

export function MapProduct({
  goods,
  bilateral,
  product,
  select,
  sort,
}: {
  goods?: ProductAccount[]
  bilateral: boolean
  product: string
  select: (code: string) => void
  sort: Direction
}) {
  const [query, search] = useState('')
  const [open, toggle] = useState(false)
  const [index, focus] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const options = useMemo(() => {
    const values = new Map(
      goods?.map((r) => [r.code, sort === 'total' ? r.bought + r.sold : sort === 'exports' ? r.sold : r.bought]),
    )
    return (bilateral && values.size ? [...values.keys()] : headings)
      .map((code) => ({ code, value: values.get(code) ?? 0 }))
      .sort((a, b) => b.value - a.value || a.code.localeCompare(b.code))
  }, [goods, sort, bilateral])
  const results = options
    .filter((p) => productMatches({ code: p.code, query }))
    .sort((a, b) => productPriority({ code: a.code, query }) - productPriority({ code: b.code, query }))
    .slice(0, 40)
  function close() {
    toggle(false)
    focus(0)
    search('')
  }
  function choose(code: string) {
    close()
    input.current?.blur()
    select(code)
  }
  function move(next: number) {
    const i = Math.max(0, Math.min(results.length - 1, next))
    focus(i)
    document.getElementById('route-option-' + i)?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <div
      className="map-product"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close()
      }}
    >
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls="route-options"
        aria-activedescendant={open && results[index] ? 'route-option-' + index : undefined}
        aria-autocomplete="list"
        aria-label="Map a product"
        autoComplete="off"
        enterKeyHint="go"
        value={open ? query : product ? productName(product) + ' · ' + product : ''}
        title={product ? long[product] : undefined}
        placeholder={open ? 'Search products or HS codes' : 'All goods · Find a product'}
        onFocus={() => toggle(true)}
        onClick={() => toggle(true)}
        onChange={(e) => {
          search(e.target.value)
          focus(0)
          toggle(true)
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') {
            e.preventDefault()
            close()
            input.current?.blur()
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            toggle(true)
            move(index + (e.key === 'ArrowDown' ? 1 : -1))
          }
          if (e.key === 'Enter' && results[index]) {
            e.preventDefault()
            choose(results[index].code)
          }
        }}
      />
      {product ? (
        <button
          type="button"
          className="reset-product"
          aria-label="Show all goods"
          title="All goods"
          onClick={() => choose('')}
        >
          ×
        </button>
      ) : (
        <span className="product-chevron" />
      )}
      {open && (
        <div className="route-suggestions">
          <div className="route-guide">
            <span>HS · Product</span>
            <span>
              {sort === 'total' ? 'Total trade' : sort === 'exports' ? 'Exports' : 'Imports'} · {productYear}
            </span>
          </div>
          <div role="listbox" aria-label="Products" id="route-options" className="scroll" key={query}>
            {results.map(({ code, value }, i) => (
              <button
                type="button"
                id={'route-option-' + i}
                key={code}
                role="option"
                aria-selected={index === i}
                tabIndex={-1}
                title={long[code]}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(code)}
              >
                <small>{code}</small>
                <span>{productName(code)}</span>
                <b>{value ? amount({ value, unit: 'USD' }) : '—'}</b>
              </button>
            ))}
            {!results.length && <p>No product matches.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
