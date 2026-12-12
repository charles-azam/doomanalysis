import { benchmark } from '../chronicle/benchmark.ts'
import { female, paired } from '../chronicle/female.ts'
import { mortalitySource } from '../chronicle/sources.ts'
import { episodes } from '../chronicle/episodes.ts'
import { evaluation, repeatability } from '../chronicle/evaluation.ts'
import { record, nations } from '../chronicle/national.ts'
import { baselineEnd, consecutive, drop, horizon, start } from '../chronicle/threshold.ts'

const { packet, history } = record

export const GET = () =>
  Response.json({
    study: packet.id,
    kind: 'Historical sensitivity checks on revised data. No Astra forecasts are scored.',
    source: packet.source,
    measure: packet.measures.life_expectancy,
    rule: {
      baselineYears: 5,
      baselineEnds: [evaluation.origins[0].baselineEnd, evaluation.origins.at(-1)!.baselineEnd],
      gapYears: start - baselineEnd - 1,
      outcomeYears: horizon,
      drop,
      consecutive,
      outcome:
        'A complete window meets the rule if every year in at least one consecutive run is at or below the baseline mean minus the drop. Require every baseline and outcome year.',
    },
    fields: {
      sensitivity:
        'Count windows meeting each rule and distinct places meeting it at least once. Each window contributes at most once per rule.',
      origins: 'At each baseline end, count complete windows and windows meeting the original rule. Adjacent windows overlap.',
      firstHits: 'Earliest qualifying run for each place. Ties use the earliest baseline.',
      misses:
        'Largest fall among complete windows for each place that crosses the cutoff but never for five consecutive years. Ties use the earliest baseline.',
      baselines: 'Difference in cutoff years from replacing the 2015–19 mean with the 2020–24 mean. Negative change means a lower cutoff.',
      validation:
        'Pool only windows ending by 1998. Compare that constant rate with zero on 2001–2024 outcomes. Brier score is mean squared probability error, one vote per place. Rates are fractions.',
      history:
        'Period life expectancy at birth in years for both sexes combined, keyed by World Bank area code and year. Absent readings are missing.',
    },
    ...evaluation,
    benchmark: {
      ...benchmark,
      method:
        'Only places with complete coverage for every baseline and all model answers. Mean of historical counts and expected counts from summed percentage judgments divided by 100. Excluded places are outside this comparison only.',
    },
    historicalContext: episodes,
    repeatability: repeatability({ places: nations }),
    crossCheck: mortalitySource,
    female: {
      code: 'SP.DYN.LE00.FE.IN',
      url: 'https://data.worldbank.org/indicator/SP.DYN.LE00.FE.IN',
      method:
        'Female period life expectancy at birth in years for all income groups. Apply the same rule with its own five-year baseline to each window complete for both populations. Combined refers to both sexes.',
      history: female,
      ...paired,
    },
    history,
  })
