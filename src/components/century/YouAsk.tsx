import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { countryHere } from './youWhere.ts'
import { called, isRole, type Role } from '../../model/century/life-people.ts'
import { bornFrom, bornTo } from '../../model/century/life.ts'
import '../../styles/century-ask.css'

/**
 * The two blanks of "I was born in … in …", on Your life and on the first page of the book. Each says what is missing in its own words,
 * at the end of the sentence they stand in (`.you-ask`): when its year is out of range, and when the link or button of the sentence is pressed too early.
 */
export const possible = (year: number): boolean => Number.isInteger(year) && year >= bornFrom && year <= bornTo
/** What is wrong with an address that names a birth no life here can have. */
export function strangeIn({ countries }: { countries: [string, string][] }): string {
  const query = new URLSearchParams(window.location.search), born = query.get('born'), iso3 = query.get('in')
  const wrongYear = born !== null && !possible(Number(born)), wrongPlace = iso3 !== null ? !countries.some(([id]) => id === iso3) : born !== null
  return [
    wrongYear ? `This address asks for a birth in “${born!.slice(0, 12)}”. Lives here begin in ${bornFrom} to ${bornTo}.` : iso3 !== null && born === null ? 'This address names no year of birth.' : '',
    wrongPlace ? (iso3 === null ? 'This address names no country.' : `This address names a country that has no page here: “${iso3.slice(0, 12)}”.`) : '',
  ].filter(Boolean).join(' ')
}

/** How the sentence of a birth begins: the first birth typed is the reader's own, and any other is somebody's. */
export const opens = ({ born, own }: { born: number | null; own: boolean }): string => (born !== null && born > 2026 ? 'A child will be born in ' : own ? 'I was born in ' : 'Somebody was born in ')

/** Whose birth the sentence is about: its first word is a choice, as the year and the country are. */
export function Who({ role, born, change }: { role: Role | null; born: number | null; change: (role: Role | null) => void }) {
  return (
    <>
      <span className="you-place">
        <span className="you-blank">{role === null ? 'Somebody' : called[role]}</span>
        <select aria-label="Who this is to you" value={role ?? ''} onChange={(event) => change(isRole(event.target.value) ? event.target.value : null)}>
          {offered.map((other) => <option key={other} value={other}>{called[other]}</option>)}
          <option value="">Somebody</option>
        </select>
      </span>
      {born !== null && born > 2026 ? ' will be born in ' : ' was born in '}
    </>
  )
}
/** In the order in which people look somebody up. */
const offered: Role[] = ['me', 'mother', 'father', 'daughter', 'son', 'child', 'friend', 'grandmother', 'grandfather']

function useAsked({ blank, empty }: { blank: RefObject<HTMLElement | null>; empty: boolean }): { asked: boolean; place: Element | null } {
  const [asked, setAsked] = useState(false)
  const [place, setPlace] = useState<Element | null>(null)
  useEffect(() => {
    const sentence = blank.current?.closest('.you-ask') ?? null
    setPlace(sentence?.parentElement?.querySelector('.you-missing') ?? sentence)
    if (!sentence || !empty) { setAsked(false); return }
    const follow = (event: Event): void => { if (!(event.target as Element).closest('a.act, button')) return; event.preventDefault(); setAsked(true) }
    sentence.addEventListener('click', follow)
    return () => sentence.removeEventListener('click', follow)
  }, [blank, empty])
  return { asked: asked && empty, place: place }
}
/** What to give instead of what was typed. Many people type their age: it leaves two years to choose from. */
export function yearAsked({ typed, now }: { typed: string; /** The year in which it is typed. */ now: number }): string {
  const age = Number(typed)
  return /^\d{2}$/.test(typed) && possible(now - age - 1) ? `Give the year. At ${age} it is ${now - age - 1} or ${now - age}.` : `Give a year of birth from ${bornFrom} to ${bornTo}.`
}
const Missing = ({ place, text }: { place: Element | null; text: string }) => (place === null || text === '' ? null : createPortal(<small className="you-lack" role="status">{text} </small>, place))

export function Year({ born, change, given = '', doubt }: {
  born: number | null; change: (born: number) => void
  /** What a link gave as a year that no life here can begin in. */
  given?: string
  /** Told when what stands in the blank stops being a year of birth, and when it is one again. */
  doubt?: (wrong: boolean) => void
}) {
  const kept = born === null ? given : String(born)
  const [typed, setTyped] = useState(kept)
  const [left, setLeft] = useState(true)
  const blank = useRef<HTMLInputElement>(null)
  useEffect(() => setTyped(kept), [kept])
  const wrong = typed !== '' && !possible(Number(typed)) && (typed.length === 4 || left)
  const { asked, place } = useAsked({ blank: blank, empty: born === null || wrong })
  useEffect(() => doubt?.(wrong), [doubt, wrong])
  const settle = (year: number): void => {
    setTyped(String(year))
    if (year !== born) change(year)
  }
  const step = (event: KeyboardEvent): void => {
    if (event.key === 'Enter') blank.current?.blur()
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    settle(Math.min(bornTo, Math.max(bornFrom, (possible(Number(typed)) ? Number(typed) : 1990) + (event.key === 'ArrowUp' ? 1 : -1))))
  }
  return (
    <>
      <input ref={blank} className="you-blank you-year" type="text" inputMode="numeric" autoComplete="off" maxLength={4} aria-label="Year of birth" aria-invalid={wrong || asked} placeholder="year" value={typed}
        onFocus={(event) => { setLeft(false); event.target.select() }} onKeyDown={step} onBlur={() => { setLeft(true); if (typed === '') setTyped(kept) }}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '')
          setTyped(digits)
          if (possible(Number(digits)) && Number(digits) !== born) change(Number(digits))
        }} />
      <Missing place={place} text={wrong || asked ? yearAsked({ typed: typed, now: new Date().getFullYear() }) : ''} />
    </>
  )
}
export function Country({ iso3, countries, change, needed = false, quiet = false }: { iso3: string | null; countries: [string, string][]; change: (iso3: string) => void; /** Says at once that it is missing. */ needed?: boolean; /** Lets the year speak first: one message at a time. */ quiet?: boolean }) {
  const blank = useRef<HTMLSelectElement>(null)
  const { asked, place } = useAsked({ blank: blank, empty: iso3 === null })
  const missing = iso3 === null && (asked || needed)
  return (
    <span className="you-place">
      <span className="you-blank">{countries.find(([id]) => id === iso3)?.[1] ?? 'a country'}</span>.
      <select ref={blank} aria-label="Country" aria-invalid={missing} value={iso3 ?? ''} onChange={(event) => { if (event.target.value !== '') change(event.target.value) }}>
        {iso3 === null && <option value="">a country</option>}
        {countries.map(([id, name]) => <option key={id} value={id}>{name.replace(/^the /, '')}</option>)}
      </select>
      <Missing place={place} text={missing && !quiet ? 'Choose a country.' : ''} />
    </span>
  )
}
/** What stands over a life that somebody sent: the reader's own birth, for both lives to be read side by side. */
export function AndYou({ countries, busy, onRead }: { countries: [string, string][]; busy: boolean; onRead: (who: { born: number; iso3: string }) => void }) {
  const [born, setBorn] = useState<number | null>(null), [iso3, setIso3] = useState<string | null>(null)
  useEffect(() => { const here = countryHere(); if (here !== null && countries.some(([id]) => id === here)) setIso3(here) }, [countries])
  const read = (): void => { if (born !== null && iso3 !== null) onRead({ born: born, iso3: iso3 }) }
  return (
    <div className="you-both-ask" onKeyDown={(event) => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement) { event.preventDefault(); read() } }}>
      <div className="you-ask">
        <p>Somebody sent you this life. And you? {opens({ born: born, own: true })}<Year born={born} change={setBorn} /> in <Country iso3={iso3} countries={countries} quiet={born === null} change={setIso3} /></p>
        <button type="button" className="go" disabled={busy} onClick={read}>Read both, side by side</button>
      </div>
    </div>
  )
}
