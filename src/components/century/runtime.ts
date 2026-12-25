import { century } from '../../model/century/engine.ts'
import type { Counted } from '../../model/century/behind-file.ts'
import type { Telling } from '../../model/century/local.ts'
import type { Note } from '../../model/century/notes.ts'
import type { Odds } from '../../model/century/odds.ts'
import type { Century, Setup } from '../../model/century/setup.ts'
import type { Fact, Facts, Words } from '../../model/century/words.ts'
import type { Answer, Asked, Lucky, Spared } from './ahead.worker.ts'
import type { Opened } from './film.ts'
import { lucks } from './lucks.ts'
import { withSubject } from './reasons.ts'
import { anotherFuture } from './today.ts'
import { officeOf } from './told.ts'
import { centuryWithout } from '../../model/century/without.ts'

/** The engine in the reader's browser: its data is fetched once, when a page first needs it. */
let setup: Promise<Setup> | null = null
let words: Promise<Words> | null = null
export function engineData(): Promise<Setup> {
  setup ??= fetch('/century/engine.json').then((answer) => answer.json() as Promise<Setup>)
  return setup
}
export function wordData(): Promise<Words> {
  words ??= fetch('/century/words.json').then((answer) => answer.json() as Promise<Words>)
  return words
}
let counts: Promise<Counted> | null = null
/** How often the things behind a note come in all the futures. */
export function countedData(): Promise<Counted> {
  counts ??= fetch('/century/behind.json').then((answer) => answer.json() as Promise<Counted>)
  return counts
}
const locals = new Map<string, Promise<Telling | null>>()
/** The words with the sentences written for these countries. */
export async function wordsFor({ places }: { places: string[] }): Promise<Words> {
  const base = await wordData()
  const own = await Promise.all(places.map((iso3) => {
    const known = locals.get(iso3) ?? fetch(`/century/local/${iso3}.json`).then((answer) => (answer.ok ? (answer.json() as Promise<Telling>) : null))
    locals.set(iso3, known)
    return known
  }))
  return { ...base, local: Object.fromEntries(own.flatMap((telling) => (telling ? [[telling.iso3, telling]] : []))) }
}
const facts = new Map<string, Promise<Facts>>()
/** The fact of today behind an entry of the record. */
export async function factData({ id, file }: { id: string; file: string }): Promise<Fact | null> {
  const read = ({ name }: { name: string }): Promise<Facts> => {
    const known = facts.get(name) ?? fetch(`/century/facts/${name}.json`).then((answer) => answer.json() as Promise<Facts>)
    facts.set(name, known)
    return known
  }
  const own = (await read({ name: file }))[id]
  if (!id.startsWith('with:')) return own ?? null
  // A quarrel may stand in the file of either country, or in neither. The line is told of the other one, and may leave out its name.
  const rival = id.slice(5), theirs = own ? undefined : (await read({ name: rival }))[`with:${file}`], { names } = await wordData()
  const told = ({ fact, of, about }: { fact: Fact; of: string; about: string }): Fact => ({ ...fact, today: withSubject({ text: fact.today, rival: names[about] ?? about, of: names[of] ?? of }) })
  return own ? told({ fact: own, of: file, about: rival }) : theirs ? told({ fact: theirs, of: rival, about: file }) : { today: 'Neither country’s file names a quarrel between them in 2026.', source: null }
}
const spread = new Map<string, Promise<unknown>>()
/** What all the futures hold for one country, or for `world` the facts of today that no file of the world keeps. Null for a country no future has been counted for. */
export function oddsData<T>({ file }: { file: string }): Promise<T | null> {
  const known = spread.get(file) ?? fetch(`/century/spread/${file}.json`).then((answer) => (answer.ok ? answer.json() : null))
  spread.set(file, known)
  return known as Promise<T | null>
}
/** The fact of today behind a note: the one it names, else what the counts and the readings say of its kind. */
export async function factBehind({ note }: { note: Note }): Promise<Fact | null> {
  const own = note.fact === null ? null : await factData(note.fact)
  if (own !== null) return own
  const world = note.type === 'shortage' ? note.key.split(':').slice(0, 2).join(':')
    : note.type === 'warming' ? 'warming'
    : note.type === 'ai' || note.type === 'ruin' ? (note.key.startsWith('ai:escape') ? 'escape' : 'pace')
    : note.type === 'pandemic' ? 'engineered' : null
  if (world !== null) return (await oddsData<Facts>({ file: 'world' }))?.[world] ?? null
  const here = ['coup', 'coup-failed', 'democracy-falls', 'democracy-rises', 'uprising', 'takeover', 'power-changes', 'election'].includes(note.type) ? 'freedom'
    : ['conflict-start', 'war-start', 'conflict-rise', 'conflict-end', 'conflict-cool'].includes(note.type) ? 'fighting'
    : note.type === 'slump' ? 'growth' : null
  return here === null || note.places.length === 0 ? null : ((await oddsData<Odds>({ file: note.places[0] }))?.facts[here] ?? null)
}
const kept = new Map<string, Promise<Century>>()
/**
 * The century with this number, less the events taken out. The same number and the same events taken out always give the same century, and two who ask for it at once get one run.
 * A century without an event keeps the world totals of the whole one, so that only what the event led to changes.
 */
export function play({ seed, removed = [] }: { seed: number; removed?: string[] }): Promise<Century> {
  const id = `${seed}|${[...removed].sort().join('|')}`
  const known = kept.get(id)
  if (known) return known
  const run = async (): Promise<Century> => {
    const data = await engineData(), whole = removed.length > 0 ? { scales: (await play({ seed: seed })).scales } : {}
    // Lets the page draw its waiting state before the processor is busy.
    await new Promise((done) => setTimeout(done, 20))
    return centuryWithout({ setup: data, seed: seed, removed: removed, ...whole })
  }
  const running = run()
  keep({ id: id, running: running })
  return running
}
/** The last centuries run, as many as the events of one life and those of the one before it. */
const most = 28
function keep({ id, running }: { id: string; running: Promise<Century> }): void {
  if (kept.size >= most) kept.delete(kept.keys().next().value as string)
  kept.set(id, running)
}
/** The helper that runs centuries beside the page, whether this browser can do without the page at all, and what the helper has been asked. */
let helper: Worker | null = null, helpless = typeof Worker === 'undefined', asked = 0
const waiting = new Map<number, { question: Asked; answer: (run: Century) => void }>()
function helperOf(): Worker {
  if (helper !== null) return helper
  helper = new Worker(new URL('./ahead.worker.ts', import.meta.url), { type: 'module' })
  helper.addEventListener('message', (event: MessageEvent<Answer>) => { waiting.get(event.data.id)?.answer(event.data.run); waiting.delete(event.data.id) })
  // A helper that cannot start leaves its questions to the page.
  helper.addEventListener('error', () => {
    helpless = true
    for (const { question, answer } of waiting.values()) void engineData().then((data) => answer(centuryWithout({ setup: data, seed: question.seed, removed: question.removed, scales: question.scales })))
    waiting.clear()
  })
  return helper
}
/** The century without some events, run beside the page before anybody asks for it: the press that does is answered at once. */
export function ahead({ seed, removed }: { seed: number; removed: string[] }): Promise<Century> {
  const id = `${seed}|${[...removed].sort().join('|')}`, known = kept.get(id)
  if (known) return known
  if (helpless) return play({ seed: seed, removed: removed })
  const run = async (): Promise<Century> => {
    const question: Asked = { id: ++asked, seed: seed, removed: removed, scales: (await play({ seed: seed })).scales }
    return new Promise<Century>((done) => { waiting.set(question.id, { question: question, answer: done }); helperOf().postMessage(question) })
  }
  const running = run()
  keep({ id: id, running: running })
  return running
}
/** A helper of its own, which stops with the question: a reader who puts the event back needs no answer. */
export function withOtherLuck({ seed, removed, cut, onEach }: { seed: number; removed: string[]; cut: { key: string; year: number }; /** Called after each time, with how many fewer people are killed in those played so far and how many are left. Where this browser has no helper, nothing is played and none is left. */ onEach: (so: { again: number[]; left: number }) => void }): () => void {
  if (helpless) { onEach({ again: [], left: 0 }); return () => undefined }
  const own = new Worker(new URL('./ahead.worker.ts', import.meta.url), { type: 'module' }), found: number[] = []
  let left = lucks
  own.addEventListener('message', (event: MessageEvent<Spared>) => {
    if (event.data.fewer !== null) found.push(event.data.fewer)
    left -= 1
    if (left === 0) own.terminate()
    onEach({ again: [...found], left: left })
  })
  own.addEventListener('error', () => { own.terminate(); onEach({ again: found, left: 0 }) })
  for (let luck = 0; luck < lucks; luck++) own.postMessage({ id: luck, seed: seed, removed: removed, cut: cut, luck: luck } satisfies Lucky)
  return () => own.terminate()
}
/** The reader's own year of birth and country, kept in this browser only. */
export type Reader = { born: number; iso3: string }
type Kept = Reader & { /** When it was typed, in milliseconds. */ at?: number }
const keptReader = (): Kept | null => { const found = localStorage.getItem('century-reader'); return found === null ? null : (JSON.parse(found) as Kept) }
export function reader(): Reader | null {
  const kept = keptReader()
  return kept === null ? null : { born: kept.born, iso3: kept.iso3 }
}
export const sameBirth = (a: Reader | null, b: Reader | null): boolean => a !== null && b !== null && a.born === b.born && a.iso3 === b.iso3
/** How long a birth stands before the next one typed is somebody else’s, and not a correction. */
const settles = 20_000
/** Keeps whose birth the reader's own is: the first one typed. A later one is somebody else's, unless the reader says that it is theirs. */
export function remember({ born, iso3, own = false }: Reader & { own?: boolean }): void {
  const known = keptReader(), same = sameBirth(known, { born: born, iso3: iso3 })
  if (known !== null && !own && !same && Date.now() - (known.at ?? 0) > settles) return
  localStorage.setItem('century-reader', JSON.stringify({ born: born, iso3: iso3, at: same ? known?.at : Date.now() }))
  window.dispatchEvent(new Event('century-reader'))
}
/** The futures whose books this browser has opened. */
export const visited = (): number[] => JSON.parse(localStorage.getItem('century-read') ?? '[]') as number[]
export function visit({ seed }: { seed: number }): void {
  const all = visited()
  if (!all.includes(seed)) localStorage.setItem('century-read', JSON.stringify([...all, seed].slice(-400)))
}
/** The histories offered under the last pages this browser has shown, the last ones last. */
const offersKey = 'century-offers'
export const offeredBefore = (): number[] => JSON.parse(localStorage.getItem(offersKey) ?? '[]') as number[]
export const keepOffered = ({ seeds }: { seeds: number[] }): void => localStorage.setItem(offersKey, JSON.stringify([...offeredBefore().filter((seed) => !seeds.includes(seed)), ...seeds]))

/** Where the reader last stayed in each history: a passage, and its year. */
export type Bookmark = { id: string; year: number }
const marksKey = 'century-places'
const bookmarks = (): [number, Bookmark][] => JSON.parse(localStorage.getItem(marksKey) ?? '[]') as [number, Bookmark][]
export const bookmarkIn = ({ seed }: { seed: number }): Bookmark | null => bookmarks().find(([entry]) => entry === seed)?.[1] ?? null
/** Keeps a place, or forgets it once the end has been read. */
export function keepBookmark({ seed, at }: { seed: number; at: Bookmark | null }): void {
  const others = bookmarks().filter(([entry]) => entry !== seed)
  localStorage.setItem(marksKey, JSON.stringify([...others, ...(at === null ? [] : [[seed, at] as const])].slice(-60)))
}
/** Another future, dealt at random: one that nobody has written out, whose frame story this browser has not opened (today.ts). */
export const dealt = ({ futures, written }: { futures: number; written: number[] }): number => anotherFuture({ futures: futures, written: written, opened: visited(), frameOf: officeOf })
/** A history written in full, with its book, as its own page has it. */
const volumes = new Map<number, Promise<Opened>>()
export function writtenVolume({ seed }: { seed: number }): Promise<Opened> {
  const found = volumes.get(seed) ?? fetch(`/century/future/${seed}.json`).then((answer) => answer.json() as Promise<Opened>)
  volumes.set(seed, found)
  return found
}
