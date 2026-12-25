import { century } from '../../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import { people, sharesIn } from '../../src/model/century/measure.ts'
import { labelOf } from '../../src/model/century/notes.ts'
import { writtenBooks } from '../../src/model/century/published.ts'
import { revise } from '../../src/model/century/revise.ts'

/**
 * Prints a written book as the page shows it once an event is taken out, for the author who sets its {~n} marks and writes its endings:
 * node --experimental-strip-types scripts/century/without.ts <future> <event number> [all] [IND CHN …]
 * `[-…-]` is struck out and `[+…+]` corrected; GONE marks a passage that falls whole, ADDED one that the program tells. Without `all` it leaves out what
 * stays as it was. With countries it prints instead what happens to them in the century without the event, and their state every ten years.
 */
const [seed, n] = process.argv.slice(2).map(Number), all = process.argv.includes('all')
const followed = process.argv.slice(4).filter((word) => /^[A-Z]{3}$/.test(word))
const setup = loadSetup({ from: 2025 }), words = loadWords()
const book = writtenBooks().find((entry) => entry.seed === seed)
if (!book) throw new Error(`No book of future ${seed} in src/data/century/books/`)
const was = century({ setup: setup, seed: seed, to: 2100 }), event = was.events[n]
if (!event) throw new Error(`Future ${seed} has no event ${n}`)
const now = century({ setup: setup, seed: seed, to: 2100, removed: new Set([event.key]), scales: was.scales })
console.log(`Without {${n}} ${event.year} ${labelOf({ event: event, words: words })}`)
for (const year of [2029, 2039, 2049, 2059, 2069, 2079, 2089, 2100]) {
  const said = [was, now].map((run) => {
    const world = run.world[year - 2025], share = sharesIn({ century: run, year: year })
    return `${(world.pop / 1e9).toFixed(1)} billion people, $${Math.round(world.gdp / world.pop / 365)} a day, ${world.warming.toFixed(1)} °C, ${Object.entries(share).map(([name, value]) => `${name} ${Math.round(100 * value)}`).join(', ')}, ${people(world.dead)} killed since 2025`
  })
  console.log(`${year}: ${said[0]}\n  now ${said[1]}`)
}

for (const iso3 of followed) {
  const at = now.ids.indexOf(iso3), s = now.series
  console.log(`\n===== ${words.names[iso3] ?? iso3}`)
  for (const year of [2025, 2029, 2039, 2049, 2059, 2069, 2079, 2089, 2100]) {
    const k = (year - 2025) * now.ids.length + at
    console.log(`${year}: ${people(s.pop[k])}, $${Math.round(s.gdp[k] / 365)} a day, ${Math.round(s.life[k])} years${s.civil[k] === 2 ? ', civil war' : s.civil[k] === 1 ? ', armed conflict' : ''}`)
  }
  for (const entry of now.events.filter((other) => other.places.includes(iso3))) {
    const old = was.events.find((other) => other.key === entry.key)
    console.log(`${old ? `{${old.n}}` : 'NEW'} ${entry.year} ${labelOf({ event: entry, words: words })}`)
  }
}

if (followed.length === 0) {
  const next = revise({ book: book, was: was, now: now, words: words, cut: event.key })
  console.log(`\n${next.opening}\n`)
  for (const chapter of next.chapters) {
    console.log(`## ${chapter.from}–${chapter.to} ${chapter.title}\n${chapter.inWhich}\n`)
    chapter.paragraphs.forEach((text, k) => {
      const entry = chapter.set![k]
      if (all || entry.fate || text.includes('[-')) console.log(`${entry.year}${entry.fate ? ` ${entry.fate.toUpperCase()}` : ''} ${text}\n`)
    })
  }
  console.log('## closing')
  next.closing.forEach((text, k) => { const end = next.ends?.[k]; console.log(`${end ? `${end.toUpperCase()} ` : ''}${text}\n`) })
}
