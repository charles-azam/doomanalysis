import { useEffect, useState } from 'react'
import { addressOf, calledPast, forgetPast, pastLives, type Past } from './youPast.ts'

/** The lives this reader has had, each a link, and one press to forget them. The one on the page is not among them. */
export function YouPast({ now }: { /** The address of the life on the page. */ now: string }) {
  const [lives, setLives] = useState<Past[]>([])
  useEffect(() => setLives(pastLives()), [now])
  const others = lives.map((life) => ({ life: life, address: addressOf({ life: life, keys: life.keys, role: life.role ?? null, kin: life.kin ?? [] }) })).filter(({ address }) => address !== now).slice(0, 8)
  if (others.length === 0) return null
  return (
    <section className="you-past" aria-label="Lives you have read">
      <p>Lives you have read <button type="button" className="act" onClick={() => { forgetPast(); setLives([]) }}>Clear</button></p>
      <ul>{others.map(({ life, address }) => <li key={address}><a href={address}>{calledPast(life)}</a></li>)}</ul>
    </section>
  )
}
