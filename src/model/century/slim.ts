import type { Setup } from './setup.ts'

/** The setup without the words the engine never reads, to send to a browser. */
export function slim({ setup }: { setup: Setup }): Setup {
  const year = String(setup.start.year)
  const quiet = { headline: '', aside: '', sources: [] }
  return {
    ...setup,
    pairs: { sets: { [year]: setup.pairs.sets[year] }, past: { [year]: setup.pairs.past[year] ?? {} }, fighting: { [year]: setup.pairs.fighting[year] ?? {} }, since: { [year]: setup.pairs.since[year] ?? {} }, near: setup.pairs.near, land: setup.pairs.land, gone: setup.pairs.gone.filter(([, until]) => until >= setup.start.year), claims: setup.pairs.claims, ruled: setup.pairs.ruled, pacts: { [year]: setup.pairs.pacts[year] ?? [] }, toll: { [year]: setup.pairs.toll[year] ?? {} }, spent: { [year]: setup.pairs.spent[year] ?? {} }, fallen: { [year]: setup.pairs.fallen[year] }, ends: { [year]: setup.pairs.ends[year] }, takeovers: { ...setup.pairs.takeovers, won: [] }, broken: {}, shares: [] },
    goods: { ...setup.goods, goods: setup.goods.goods.map((good) => ({ ...good, buyers: {} })) },
    technologies: setup.technologies.map((entry) => ({ ...entry, ...quiet, name: '', arrived: '', today: '' })),
    hazards: setup.hazards.map((entry) => ({ ...entry, ...quiet, name: '', published: '' })),
    scheduled: setup.scheduled.map((entry) => ({ ...entry, title: '', headline: '', aside: '', source: { title: '', publisher: '', url: '', date: null } })),
  }
}
