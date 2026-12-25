import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { SearchBook, SearchContext } from '../model/atlas-directory.ts'
import type { SearchPage } from '../model/century/divides.ts'
import '../styles/atlas-finder.css'

type SearchLibrary = typeof import('../model/atlas-directory.ts')
const library = () => import('../model/atlas-directory.ts')
const countryPages = () => fetch('/atlas/divides.json').then((reply): Promise<SearchPage[]> => reply.json())
const written = () => fetch('/century/books.json').then((reply): Promise<SearchBook[]> => reply.json())
function Lens() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="M16 16l5.5 5.5" />
    </svg>
  )
}
function Finder({ context, close }: { context: SearchContext; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [query, search] = useState('')
  const [active, mark] = useState(0)
  const [loaded, load] = useState<SearchLibrary | null>()
  const [pages, setPages] = useState<SearchPage[]>()
  const [books, setBooks] = useState<SearchBook[]>()
  const awaiting = useRef(false)
  const [url] = useState(() => new URL(location.href))
  const { section, countries } = context
  const requested = section === 'industry' ? url.searchParams.get('country') : null
  const id = requested && countries.some((c) => c.id === requested) ? requested : context.id
  const find = useMemo(() => loaded?.makeFinder({ id, section, countries, pages, books }), [loaded, section, countries, id, pages, books])
  const result = useMemo(() => find?.({ input: query, url }), [find, query, url])
  const items = result?.items ?? []
  useEffect(() => {
    const node = box.current!
    node.showModal()
    input.current?.focus({ preventScroll: true })
    library().then(load, () => load(null))
    // Without the lists of country pages and of books the topics still answer.
    countryPages().then(setPages, () => setPages([]))
    written().then(setBooks, () => setBooks([]))
    return () => {
      node.close()
    }
  }, [])
  const leave = () => box.current?.close()
  function follow() {
    list.current?.querySelector<HTMLAnchorElement>('[aria-selected=true]')?.click()
  }
  useEffect(() => {
    // A rapid paste and Enter can precede the lazy topic index on a cold connection.
    if (!awaiting.current || loaded === undefined) return
    awaiting.current = false
    if (box.current?.open) follow()
  }, [loaded])
  function go(index: number) {
    mark(index)
    list.current?.children[index]?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }
  return (
    <dialog
      ref={box}
      aria-label="Find a topic"
      className="atlas-finder"
      onClose={(e) => {
        if (!e.currentTarget.open) close()
      }}
      onClick={(e) => {
        if (e.target === box.current) leave()
      }}
    >
      <div className="finder-inner">
        <div className="finder-row">
          <Lens />
          <input
            ref={input}
            role="combobox"
            aria-label="Find a topic or country"
            placeholder="Try “Egypt water 2020”"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-autocomplete="list"
            aria-controls="topic-options"
            aria-expanded="true"
            aria-activedescendant={items[active] ? 'topic-result-' + active : undefined}
            value={query}
            onChange={(e) => {
              awaiting.current = false
              search(e.target.value)
              mark(0)
              if (list.current) list.current.scrollTop = 0
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.altKey || e.metaKey || e.ctrlKey) return
              if (!items.length) {
                if (e.key === 'Enter' && query.trim() && loaded === undefined) {
                  e.preventDefault()
                  awaiting.current = true
                }
                return
              }
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                go((active + items.length + (e.key === 'ArrowDown' ? 1 : -1)) % items.length)
              } else if (e.key === 'Enter') {
                e.preventDefault()
                follow()
              }
            }}
          />
          <button type="button" aria-label="Close search" onClick={leave}>
            ×
          </button>
        </div>
        <div className="finder-context" role="status">
          <span>
            {result?.place ?? (countries.find((c) => c.id === id)?.name || 'World')}
            {result?.other ? ' ↔ ' + result.other : ''}
          </span>
          <span>
            {result
              ? result.browsing
                ? 'Search ' + result.count + ' topics'
                : items.length + ' ' + (items.length === 1 ? 'topic' : 'topics')
              : loaded === null
                ? 'Index unavailable'
                : 'Loading…'}
          </span>
        </div>
        <div className="finder-options" ref={list} role="listbox" aria-label="Topics" id="topic-options">
          {items.map(({ title, category, href, key, label }, i) => (
            <a
              key={key + href}
              href={href}
              tabIndex={-1}
              role="option"
              aria-selected={i === active}
              id={'topic-result-' + i}
              onClick={(event) => {
                if (!event.ctrlKey && !event.metaKey) leave()
              }}
            >
              <span>{title}</span>
              <small>
                {category}
                {label &&
                label !== result?.place &&
                label !== result?.place + ' ↔ ' + result?.other &&
                !title.startsWith(label + ' ·')
                  ? ' · ' + label
                  : ''}
              </small>
            </a>
          ))}
        </div>
        {loaded === null && (
          <p role="alert">
            The topic index did not load.{' '}
            <button type="button" onClick={() => library().then(load, () => load(null))}>
              Try again
            </button>
            {' · '}
            <button type="button" onClick={() => location.reload()}>
              Reload this page
            </button>
          </p>
        )}
        {result && !items.length && (
          <p>
            {result.asked
              ? 'No matching chart for ' + result.asked + '. '
              : 'No matching topic. Try a country and one term, such as '}
            <button
              type="button"
              onClick={() => {
                search(
                  result.asked ? query.replace(new RegExp('\\b' + result.asked + '\\b'), '').trim() : 'Egypt water',
                )
                mark(0)
                input.current?.focus()
              }}
            >
              {result.asked ? 'Remove the year' : 'Egypt water'}
            </button>
            .
          </p>
        )}
      </div>
    </dialog>
  )
}
export function AtlasFinder(context: SearchContext) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setSlot(document.getElementById('atlas-search'))
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented ||
        event.isComposing
      )
        return
      if (document.querySelector('dialog[open]') || !trigger.current?.getClientRects().length) return
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest('input,textarea,select,[role="textbox"],[role="combobox"]'))
      )
        return
      event.preventDefault()
      setOpen(true)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return (
    slot &&
    createPortal(
      <>
        <button
          ref={trigger}
          type="button"
          className="atlas-find"
          aria-label="Find a topic"
          aria-keyshortcuts="/"
          aria-haspopup="dialog"
          title="Find a topic or country (/)"
          onClick={() => setOpen(true)}
        >
          <Lens />
          <span>Search topics</span>
          <kbd>/</kbd>
        </button>
        {open && createPortal(<Finder context={context} close={() => setOpen(false)} />, document.body)}
      </>,
      slot,
    )
  )
}
