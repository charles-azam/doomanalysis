import pairs from './century/pairs.json' with { type: 'json' }
import shelf from './century/shelf.json' with { type: 'json' }
import start from './century/starts/2025.json' with { type: 'json' }
import { modelFile } from './model.ts'

/**
 * The two models of the site give two numbers. These lines say what each rests on, and read both from their files.
 * Doom: extinction, or no recovery within a century. Century stops a record when more than half of humanity dies within a year.
 */
const percent = (share: number): string => `${(100 * share).toFixed(share < 0.1 ? 1 : 0)}%`
const doom = modelFile.summary === null ? null : percent(modelFile.summary.outcomes.doom)
const stopped = percent(shelf.stopped / shelf.futures), many = shelf.futures.toLocaleString('en-US')
/** The first year of the record that the rates of Century are fitted on. */
const since = start.year - pairs.sets['2025'].years

/** On the front page, about the forecast. The link to Century stands between the two halves. */
export const besideForecast = {
  forecast: `Our two methods disagree. Here Jev, an AI model that answers with a probability, judged doom itself${doom === null ? '' : `: ${doom}`}.`,
  century: `counts the wars and coups since ${since}, takes growth and clean power from outside forecasts, and judges what neither holds: more than half of humanity dies within a year in ${stopped} of its futures.`,
}
/** On the pages of Century, about itself. */
export const besideCentury = {
  century: `Here the record since ${since} sets the chance of a war or a coup, lower where people are richer and freer, so both grow rarer. Growth and clean power follow outside forecasts, and what neither holds is judged: in ${stopped} of ${many} futures more than half of humanity dies within a year, and the record stops.`,
  forecast: doom === null ? '' : `gives doom ${doom}: there Jev, an AI model that answers a question with a probability, judged doom itself from sentences of Wikipedia.`,
}
/** On the countries of the forecast, whose grades are judged and not computed. */
export const besideCountries = { forecast: 'Our two methods can disagree. Here Jev, an AI model that answers with a probability, judged each grade.', century: `computes each country year by year from the record since ${since}.` }
