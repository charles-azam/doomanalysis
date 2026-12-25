import { useEffect, useState } from 'react'
import { changeOf, type Change } from './changed.ts'
import { ahead } from './runtime.ts'
import type { Cut } from './taking.ts'
import type { Century, Setup } from '../../model/century/setup.ts'
import type { Person } from '../../model/century/life.ts'
import type { Words } from '../../model/century/words.ts'

/** A life as it stands on a page, and the events in it that can be taken out. */
type Standing = { who: Person; run: Century; /** The events taken out already. */ keys: string[]; cuts: Cut[]; setup: Setup; words: Words }
/**
 * What taking each of these events out would do to this life. The century is run again without each of them, one after the other and beside the page,
 * so that nothing is offered whose answer is that nothing changes. `done` once all are known.
 */
export function useChanges(standing: Standing | null): { /** The name of the life and of what was taken out of it. */ id: string; changes: Map<string, Change>; done: boolean } {
  const id = standing === null ? '' : [standing.run.seed, standing.who.born, standing.who.iso3, ...standing.keys, '|', ...standing.cuts.map((cut) => cut.key)].join(' ')
  const [found, setFound] = useState<{ id: string; changes: Map<string, Change>; done: boolean }>({ id: '', changes: new Map(), done: false })
  useEffect(() => {
    if (standing === null) return
    let here = true
    const { who, run, keys, cuts, setup, words } = standing, changes = new Map<string, Change>()
    void (async () => {
      for (const cut of cuts) {
        const now = await ahead({ seed: run.seed, removed: [...keys, cut.key] })
        if (!here) return
        changes.set(cut.key, changeOf({ who: who, was: run, now: now, key: cut.key, setup: setup, words: words }))
        setFound({ id: id, changes: new Map(changes), done: false })
      }
      setFound({ id: id, changes: changes, done: true })
    })()
    return () => { here = false }
    // The name of the life stands for all that is in it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  return found.id === id ? found : { id: id, changes: new Map(), done: false }
}
/** How long the question may wait for all the answers, in milliseconds. */
const patience = 2500
/**
 * What the large button asks, once and for all: a question that changed under the finger would answer another one. It waits until every answer is known, or for as long as somebody would,
 * and then stays until the life does not. Undefined while it waits, null where there is nothing to ask.
 */
export function useAsked<T>({ id, next, done }: { id: string; next: T | null; done: boolean }): T | null | undefined {
  const [held, setHeld] = useState<{ id: string; next: T | null } | null>(null), [late, setLate] = useState('')
  useEffect(() => { const timer = window.setTimeout(() => setLate(id), patience); return () => window.clearTimeout(timer) }, [id])
  const settled = id !== '' && held?.id !== id && (done || (late === id && next !== null))
  useEffect(() => { if (settled) setHeld({ id: id, next: next }) })
  return held?.id === id ? held.next : settled ? next : undefined
}
