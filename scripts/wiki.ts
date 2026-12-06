import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { htmlToText } from '../src/model/wikitext.ts'

/**
 * Reads English Wikipedia for the research agents and the fact checks.
 *   node --experimental-strip-types scripts/wiki.ts search "copper production by country"
 *   node --experimental-strip-types scripts/wiki.ts read "Copper"            (the cached copy if there is one, else the latest revision)
 *   node --experimental-strip-types scripts/wiki.ts read "Copper" --fresh    (always the latest revision)
 *   node --experimental-strip-types scripts/wiki.ts read "Copper" --revision 1388231606
 * `read` writes the article as plain text (tables kept, one row per line) under research/v0.4/wikipedia/
 * and prints where. Every request waits its turn behind one lock, so many agents can call it at once
 * without Wikipedia refusing them. The cache keeps every revision read, the titles Wikipedia lacks and the
 * searches made (these two for thirty days), so a re-run asks Wikipedia only for what it has not seen.
 * Wikipedia allows 10 requests a minute to a client it cannot identify and 200 to one whose User-Agent gives a
 * contact URL (https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits).
 */

export type Article = { title: string; revision: number; date: string; path: string; text: string }

const root = resolve(import.meta.dirname, '..')
export const cacheDir = join(root, 'research', 'v0.4', 'wikipedia')
// Wikipedia asks for three requests at a time or fewer: three slots, each a directory naming the process that holds it.
const slots = [0, 1, 2].map((slot) => join(cacheDir, slot === 0 ? '.lock' : `.lock${slot}`))
const stampFile = join(cacheDir, '.last-request')
const missingDir = join(cacheDir, '.missing')
const searchDir = join(cacheDir, '.searches')
const recheckMs = 30 * 86_400_000
const spacingMs = 500
const userAgent = 'doom-analysis-build/0.4 (https://doomanalysis.com)'

const wait = ({ ms }: { ms: number }): Promise<void> => new Promise((done) => setTimeout(done, ms))
const fileStem = ({ title }: { title: string }): string => title.replace(/ /g, '_').replace(/\//g, '%2F')
const recent = ({ path }: { path: string }): boolean => existsSync(path) && Date.now() - statSync(path).mtimeMs < recheckMs

/** A title Wikipedia had no article for, in the last thirty days (one file per title, so processes never clash). */
const knownMissing = ({ title }: { title: string }): boolean => recent({ path: join(missingDir, fileStem({ title: title })) })
const rememberMissing = ({ title }: { title: string }): void => {
  mkdirSync(missingDir, { recursive: true })
  writeFileSync(join(missingDir, fileStem({ title: title })), new Date().toISOString().slice(0, 10))
}

/** The process that holds a slot, if it wrote its id (it may be releasing the slot as this reads). */
const slotHolder = ({ slot }: { slot: string }): number | null => {
  try {
    const pid = Number(readFileSync(join(slot, 'holder'), 'utf8'))
    return pid > 0 ? pid : null
  } catch {
    return null
  }
}
const isAlive = ({ pid }: { pid: number }): boolean => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

/** Takes a free slot, or one whose holder is gone (killed while it held it) or that names no holder after two minutes. */
async function takeSlot(): Promise<string> {
  for (;;) {
    for (const slot of slots) {
      try {
        mkdirSync(slot)
        writeFileSync(join(slot, 'holder'), String(process.pid))
        return slot
      } catch {
        const holder = slotHolder({ slot: slot })
        const stale = holder !== null ? !isAlive({ pid: holder }) : existsSync(slot) && Date.now() - statSync(slot).mtimeMs > 120_000
        if (stale) rmSync(slot, { recursive: true, force: true })
      }
    }
    await wait({ ms: 100 + Math.random() * 200 })
  }
}

/** At most three requests to the Wikipedia API at once across every process on this machine, started 0.5 seconds apart. */
async function api({ params }: { params: Record<string, string> }): Promise<unknown> {
  mkdirSync(cacheDir, { recursive: true })
  const slot = await takeSlot()
  try {
    const url = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ ...params, format: 'json', formatversion: '2' })}`
    for (let attempt = 1; ; attempt++) {
      for (;;) {
        const last = existsSync(stampFile) ? Number(readFileSync(stampFile, 'utf8')) : 0
        const due = last + spacingMs - Date.now()
        if (due <= 0) break
        await wait({ ms: due + Math.random() * 50 })
      }
      writeFileSync(stampFile, String(Date.now()))
      const response = await fetch(url, { headers: { 'User-Agent': userAgent } })
      if (response.ok) return await response.json()
      if ((response.status === 429 || response.status >= 500) && attempt < 8) {
        // Wikipedia says how long to wait ("retry-after: 3"); waiting longer only holds every other reader back.
        const asked = Number(response.headers.get('retry-after'))
        await wait({ ms: (asked > 0 ? asked * 1000 : 5_000) * attempt })
        continue
      }
      throw new Error(`Wikipedia answered ${response.status}`)
    }
  } finally {
    rmSync(slot, { recursive: true, force: true })
  }
}

/** The copy of an article in the cache: at `revision`, or the latest one cached. */
export function cached({ title, revision }: { title: string; revision?: number }): Article | undefined {
  if (!existsSync(cacheDir)) return undefined
  const prefix = `${fileStem({ title: title })}@`
  const names = readdirSync(cacheDir)
    .filter((name) => name.startsWith(prefix) && name.endsWith('.txt'))
    .filter((name) => revision === undefined || name.startsWith(`${prefix}${revision}@`))
    .sort()
  const name = names.at(-1)
  if (name === undefined) return undefined
  const [, rev, date] = name.slice(0, -4).split('@')
  const path = join(cacheDir, name)
  return { title: title, revision: Number(rev), date: date, path: path, text: readFileSync(path, 'utf8') }
}

type RevisionAnswer = {
  query?: { pages?: { title: string; missing?: boolean; revisions?: { revid: number; timestamp: string }[] }[]; normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[] }
}
export type Revision = { title: string; revision: number; date: string }
type ParseAnswer = { parse?: { title: string; revid: number; text: string } }
type SearchAnswer = { query?: { search?: { title: string; snippet: string; size: number }[] } }

/** One revision of an article as plain text, from the cache or parsed by Wikipedia. */
async function readRevision({ known }: { known: Revision }): Promise<Article> {
  const hit = cached({ title: known.title, revision: known.revision })
  if (hit !== undefined) return hit
  const parsed = (await api({ params: { action: 'parse', oldid: String(known.revision), prop: 'text', disableeditsection: '1', disabletoc: '1' } })) as ParseAnswer
  if (parsed.parse === undefined) throw new Error(`Wikipedia returned no text for "${known.title}"`)
  const text = htmlToText({ html: parsed.parse.text })
  const path = join(cacheDir, `${fileStem({ title: known.title })}@${known.revision}@${known.date}.txt`)
  writeFileSync(path, text)
  return { title: known.title, revision: known.revision, date: known.date, path: path, text: text }
}

/**
 * The article as plain text: a pinned revision, the cached copy, (with `fresh`) the latest revision, or the revision
 * `known` from `latestRevisions`, which saves asking for it again.
 */
export async function readArticle({ title, revision, fresh, known }: { title: string; revision?: number; fresh?: boolean; known?: Revision }): Promise<Article> {
  if (known !== undefined) return readRevision({ known: known })
  if (!fresh) {
    const hit = cached({ title: title, revision: revision })
    if (hit !== undefined) return hit
    if (revision === undefined && knownMissing({ title: title })) throw new Error(`no Wikipedia article "${title}" (asked in the last thirty days)`)
  }
  const lookup: Record<string, string> = revision === undefined ? { titles: title, redirects: '1' } : { revids: String(revision) }
  const answer = (await api({ params: { action: 'query', prop: 'revisions', rvprop: 'ids|timestamp', ...lookup } })) as RevisionAnswer
  const page = answer.query?.pages?.[0]
  const latest = page?.revisions?.[0]
  if (revision === undefined && (page === undefined || page.missing === true)) rememberMissing({ title: title })
  if (page === undefined || page.missing || latest === undefined) throw new Error(`no Wikipedia article "${title}"${revision === undefined ? '' : ` at revision ${revision}`}`)
  return readRevision({ known: { title: page.title, revision: latest.revid, date: latest.timestamp.slice(0, 10) } })
}

/**
 * Which of `titles` exist, keyed by the title asked, with the article each leads to after redirects: fifty a request.
 * Titles found missing in the last thirty days are not asked again.
 */
export async function latestRevisions({ titles }: { titles: string[] }): Promise<Map<string, Revision>> {
  const found = new Map<string, Revision>()
  const asked = titles.filter((title) => !knownMissing({ title: title }))
  for (let start = 0; start < asked.length; start += 50) {
    const batch = asked.slice(start, start + 50)
    const answer = (await api({ params: { action: 'query', prop: 'revisions', rvprop: 'ids|timestamp', titles: batch.join('|'), redirects: '1' } })) as RevisionAnswer
    const renamed = new Map([...(answer.query?.normalized ?? []), ...(answer.query?.redirects ?? [])].map((step) => [step.from, step.to]))
    const pages = new Map((answer.query?.pages ?? []).map((page) => [page.title, page]))
    for (const title of batch) {
      let final = title
      for (let hop = 0; hop < 3; hop++) final = renamed.get(final) ?? final
      const page = pages.get(final)
      const latest = page?.revisions?.[0]
      if (page !== undefined && page.missing !== true && latest !== undefined) found.set(title, { title: page.title, revision: latest.revid, date: latest.timestamp.slice(0, 10) })
      else if (page === undefined || page.missing === true) rememberMissing({ title: title })
    }
  }
  return found
}

type Hit = { title: string; snippet: string; size: number }

/** Wikipedia's search, kept thirty days. */
export async function searchArticles({ query }: { query: string }): Promise<Hit[]> {
  const path = join(searchDir, `${fileStem({ title: query.toLowerCase() }).slice(0, 200)}.json`)
  if (recent({ path: path })) return JSON.parse(readFileSync(path, 'utf8')) as Hit[]
  const answer = (await api({ params: { action: 'query', list: 'search', srsearch: query, srlimit: '12', srprop: 'snippet|size' } })) as SearchAnswer
  const hits = (answer.query?.search ?? []).map((hit) => ({ title: hit.title, snippet: hit.snippet.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), size: hit.size }))
  mkdirSync(searchDir, { recursive: true })
  writeFileSync(path, JSON.stringify(hits))
  return hits
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === import.meta.filename) {
  const [command, subject, ...flags] = process.argv.slice(2)
  if (command === 'search' && subject !== undefined) {
    for (const hit of await searchArticles({ query: subject })) console.log(`${hit.title}  (${Math.round(hit.size / 1000)} kB)\n    ${hit.snippet}`)
  } else if (command === 'read' && subject !== undefined) {
    const at = flags.indexOf('--revision')
    const article = await readArticle({ title: subject, revision: at >= 0 ? Number(flags[at + 1]) : undefined, fresh: flags.includes('--fresh') })
    console.log(`article: ${article.title}\nrevision: ${article.revision}\ndate: ${article.date}\nfile: ${article.path}\nlines: ${article.text.split('\n').length}`)
  } else {
    console.error('usage: wiki.ts search "<query>" | wiki.ts read "<article title>" [--fresh] [--revision <id>]')
    process.exit(1)
  }
}
