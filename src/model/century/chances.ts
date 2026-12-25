import { capital, inWords } from './measure.ts'
import type { Judgement, Rates } from './setup.ts'
import type { Fact, Facts } from './words.ts'
import type { Parameter } from './world-files.ts'

/** A share as people say it: "0.7 per cent". */
const cent = (share: number): string => `${Number((share * 100).toPrecision(2))} per cent`
const ten = (share: number): string => { const count = Math.round(share * 10); return `${inWords(count)} ${count === 1 ? 'time' : 'times'} in ten` }
const institute = ({ title, page }: { title: string; page: string }): Fact['source'] => ({ title: `${title}, Forecasting Research Institute`, url: `https://forecastingresearch.substack.com/p/${page}` })

/** How likely the greatest events are in the model, and where each chance comes from. No country file and no list of hazards holds them. */
export type Famines = { source: { title: string; publisher: string; url: string }; began: [iso3: string, first: number, last: number, deaths: number][] }
export function modelFacts({ judgement, readings, parameters, growth, famines }: { judgement: Judgement; readings: number; parameters: Parameter[]; growth: Rates['growth']; famines: Famines }): Facts {
  const number = (id: string): Parameter => {
    const found = parameters.find((entry) => entry.id === id)
    if (!found) throw new Error(`parameters.json has no ${id}`)
    return found
  }
  const from = (id: string): Fact['source'] => { const { source } = number(id); return { title: `${source.title}, ${source.publisher}`, url: source.url } }
  const { nuclearUse, nuclearScale, engineeredPandemic, remoteWork, robots, lossOfControl, misuse, paths } = judgement
  const read = `No record gives this number. Claude, a language model, read the evidence of 2026 ${inWords(readings)} times, and this is the reading in the middle. Half of the futures follow a panel of forecasters instead.`
  const use = `The model gives the use of a nuclear weapon ${cent(nuclearUse)} a year for the whole world, most of it in wars between two nuclear powers. ${read}`
  const starved = famines.began.map(([, , , deaths]) => deaths).sort((a, b) => a - b)
  return {
    'model:famine': { today: `${capital(inWords(starved.length))} famines have killed 100,000 people or more since ${Math.min(...famines.began.map(([, first]) => first))}, and half of them more than ${(Math.round(starved[Math.floor(starved.length / 2)] / 1e4) * 1e4).toLocaleString('en-US')}. The model gives each country a chance fitted on them: higher where people are poor, where there is war and where the government cannot be voted out, and higher again when grain is dear.`, source: { title: famines.source.title, url: famines.source.url } },
    'model:harvest': { today: `The world’s harvest of grain usually lands within ${number('harvest-spread').value} per cent of its trend. The model tells the years that fall more than 4 per cent short. Each 1 per cent that is missing raises the price by about ${number('grain-price-per-lost-harvest').value} per cent.`, source: from('harvest-spread') },
    'model:made': { today: `The model gives an epidemic made by people ${cent(engineeredPandemic.now)} a year in 2026 and ${cent(engineeredPandemic.later)} by 2060. ${read} An epidemic from nature as deadly as the influenza of 1918 has ${cent(number('pandemic-1918-size-yearly').value)} a year.`, source: from('pandemic-1918-size-yearly') },
    'model:nuclear few': { today: `${use} ${capital(ten(nuclearScale.few))} it stops after a few weapons. Each one used on a city kills about ${number('nuclear-deaths-per-weapon').value.toLocaleString('en-US')} people at once.`, source: from('nuclear-deaths-per-weapon') },
    'model:nuclear': { today: `${use} ${capital(ten(nuclearScale.regional))} it grows into a regional war, ${ten(nuclearScale.general)} into a general one. The soot of 250 weapons would leave ${cent(number('nuclear-famine-regional-war').value)} of the world’s people without food, that of 4,400 weapons ${cent(number('nuclear-famine-great-power-war').value)}.`, source: from('nuclear-famine-regional-war') },
    'model:desks': { today: `The model draws a speed of progress for AI. The year falls around ${remoteWork.explosive}, ${remoteWork.fast} or ${remoteWork.steady}, and in ${cent(paths.stall)} of futures it never comes. ${read}`, source: institute({ title: 'AI timelines', page: 'leap-wave-8-ai-timelines' }) },
    'model:robots': { today: `The model puts the billionth robot around ${robots.explosive}, ${robots.fast} or ${robots.steady}, after the machines have learned office work. ${read}`, source: { title: 'Humanoid robots, Morgan Stanley', url: 'https://www.morganstanley.com/insights/articles/humanoid-robot-market-5-trillion-by-2050' } },
    'model:escape': { today: `The model gives an AI system that escapes control between ${cent(lossOfControl.steady)} and ${cent(lossOfControl.explosive)} over the century, by the speed of progress. In ${cent(lossOfControl.terminal)} of those cases it ends the record. ${read}`, source: institute({ title: 'Forecasting major risks from AI', page: 'forecasting-major-risks-from-ai' }) },
    'model:takeover': { today: `The model gives a country seized with the help of AI between ${cent(misuse.steady)} and ${cent(misuse.explosive)} over the century, by the speed of progress. ${read}`, source: institute({ title: 'Forecasting major risks from AI', page: 'forecasting-major-risks-from-ai' }) },
    'model:slump': { today: `Every country shares one good or bad year. The model draws it from the record: ${cent(growth.world.mean)} of growth, halfway between the average of the last thirty years and that since 1870, give or take ${(growth.world.spread * 100).toFixed(1)} points, the spread of the last forty. Below −1.2 per cent it is told as a world slump.`, source: { title: 'GDP per person, World Bank', url: 'https://data.worldbank.org/indicator/NY.GDP.PCAP.KD.ZG' } },
    'model:warming': { today: `People had warmed the planet by ${number('warming-today').value.toFixed(1)} °C in 2025. Each further 1,000 billion tonnes of carbon dioxide adds about ${number('warming-per-1000-gtco2').value} °C, and perhaps as little as ${number('warming-per-1000-gtco2').low} or as much as ${number('warming-per-1000-gtco2').high}.`, source: from('warming-per-1000-gtco2') },
  }
}
