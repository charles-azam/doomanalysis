import type { Stored } from '../model/ask.ts'
import type { CountryFigure, CountryOdds, Dressing, Scene } from '../model/dress.ts'
import { causeIds } from '../model/futures.ts'
import type { RootCause } from '../model/types.ts'
import places from './answers/places.json' with { type: 'json' }
import { chains } from './chains.ts'
import { livingOrder } from './living.ts'
import { countryCaseId, countryId, countryRows, hitCases, sceneId, sceneOptions, todayCase, worldCases } from './place-questions.ts'
import { placeOf } from './places.ts'
import { countryTables } from './world/country-tables.ts'

/**
 * Jev's answers about places, arranged for the film: where each cause starts, and for every country on the map its
 * population, happiness and other figures of today (Wikipedia), and how a woman of the low or middle class lives
 * there today and in 2100 (Jev). A country Jev was not asked about keeps its figures of today and no grades.
 */
const stored = places.answers as Record<string, Stored>
const round = (value: number): number => Number(value.toFixed(3))

const scenes = Object.fromEntries(
  causeIds.flatMap((cause: RootCause) => {
    const answer = stored[sceneId(cause)]
    const options = sceneOptions({ chains: chains, cause: cause })
    if (answer === undefined || answer.value.length !== options.length) return []
    const shown = options.map((option): Scene => ({ name: option.name, places: option.places.flatMap((iso3) => placeOf({ iso3: iso3 })?.numeric ?? []) }))
    return [[cause, { options: shown, weights: answer.value.map(round) }]]
  }),
) as Dressing['scenes']

const happiness = countryRows.filter((row) => row.table === 'happiness' && row.value !== null).sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
const cases = [todayCase, ...worldCases.flatMap((world) => hitCases.map((hit) => countryCaseId(world, hit)))]
const width = livingOrder.length

/** The figures the country card shows: every list with a label, in the order of `countryTables`. */
const figuresOf = ({ iso3 }: { iso3: string }): CountryFigure[] =>
  countryTables.flatMap((spec): CountryFigure[] => {
    if (spec.label === undefined) return []
    const row = countryRows.find((entry) => entry.table === spec.id && entry.iso3 === iso3)
    if (row === undefined) return []
    const her = spec.her === true
    const local = spec.local === true
    if (spec.form === 'sections') return [{ label: spec.label, value: null, unit: null, text: null, quote: row.quote, her: her, local: local }]
    if (row.text !== null) return [{ label: spec.label, value: null, unit: null, text: row.text, quote: null, her: her, local: local }]
    return row.value === null ? [] : [{ label: spec.label, value: Number(row.value.toPrecision(4)), unit: spec.unit ?? null, text: null, quote: null, her: her, local: local }]
  })

const countries = countryRows
  .filter((row) => row.table === 'population' && row.value !== null)
  .flatMap((row): CountryOdds[] => {
    const place = placeOf({ iso3: row.iso3 })
    if (place === undefined) return []
    const answer = stored[countryId(row.iso3)]
    const happy = happiness.findIndex((entry) => entry.iso3 === row.iso3)
    const shares = answer === undefined || answer.value.length !== cases.length * width ? null : Object.fromEntries(cases.map((id, index) => [id, answer.value.slice(index * width, (index + 1) * width).map(round)]))
    return [
      {
        numeric: place.numeric,
        name: place.name,
        point: place.point,
        population: row.value ?? 0,
        happiness: happy < 0 ? null : (happiness[happy].value ?? null),
        happinessRank: happy < 0 ? null : happy + 1,
        figures: figuresOf({ iso3: row.iso3 }),
        today: shares === null ? null : shares[todayCase],
        odds: shares === null ? null : Object.fromEntries(Object.entries(shares).filter(([id]) => id !== todayCase)),
      },
    ]
  })

export const dressing: Dressing = { scenes: scenes, countries: countries, grades: [...livingOrder], happinessCount: happiness.length }
export const placesJudge = { model: places.model, date: places.date as string | null, asked: countries.filter((country) => country.odds !== null).length }
