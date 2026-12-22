# What can history teach the forecast?

Study societies from antiquity onward, with modern evidence doing most of the work of
estimating present-day effects. The rest of this document proposes how to test
that approach. The sources below are research leads. Nothing here changes the sources,
probabilities or equations used on the live site.

## What survives a change of era?

For each claim, identify what people needed, what disrupted it, what alternatives they had
and how long those alternatives took. A granary, a railway and an emergency import contract
can all help people eat after a failed harvest. They differ in capacity, delay, cost and who
can use them. Those differences belong in the simulation.

Give each finding a specific job, with a record of what would change our minds.

| What the evidence supports | What the simulator can use |
|---|---|
| An event happened at least once | A scenario to explore. Frequency remains unknown. |
| Comparable societies responded differently | A candidate variable or decision for an actor |
| A physical or accounting constraint | A rule enforced by code, with explicit units and boundaries |
| A relationship predicts outcomes in unseen settings | A forecasting input within the tested conditions |
| Credible evidence about the effect of an intervention | A candidate rule for what changes when an actor intervenes, subject to the same conditions |
| A finding fails to transfer | A recorded limit on the model, with the failed test preserved |

Predicting which districts recover does not by itself tell us how much building a road would
help. Keep forecasts and claims about interventions separate.

## What to collect

Follow places, populations and political authorities separately. A change of ruler can end a
dynasty while farms, households and trade routes persist. Record dated boundaries, predecessor
and successor relationships, and the areas the evidence actually covers.

For each question, define the comparison set before looking at outcomes. Include ordinary years,
shocks followed by recovery, and shocks that led to catastrophe. Keep places hit by one regional
event together when testing, so a single episode cannot count as many independent successes.

Preserve the source, revision, time interval, unit, range of estimates, evidence of absence,
missing evidence and disputed interpretations. Never turn a century-wide estimate into a
hundred independent annual observations. The [Seshat codebook](https://seshat-db.com/codebook)
distinguishes inferred values from documented ones. Its [CrisisDB catalogue](https://seshat-db.com/crisisdb/playground/)
lists drought, crop failure, famine and agricultural surplus. Check joint coverage and reuse
terms before choosing a sample.

## First study — who can replace a failed harvest?

**Hypothesis.** When a local harvest fails, a market that can buy and receive grain from an
unaffected supplier quickly should see a smaller price spike. The benefit may disappear if
suppliers suffer the same shock. Test the latter prediction separately.

| Evidence | What it suggests measuring | What remains unknown |
|---|---|---|
| A [study of Ptolemaic Egypt](https://www.nature.com/articles/s41467-017-00957-y) discusses a decree crediting the ruler with costly grain imports following poor Nile floods. | Outside supply and the treasury's ability to pay | The decree cannot tell us what would have happened without imports. |
| [Burgess and Donaldson](https://dave-donaldson.com/wp-content/uploads/2015/12/Burgess_Donaldson_AERPP2010.pdf) examine rainfall, rail access and famine mortality in colonial India. | Transport access before a shock | Mortality and food prices are different outcomes. |
| [Hill and Fuje](https://documents1.worldbank.org/curated/en/840771599657255297/pdf/What-is-the-Impact-of-Weather-Shocks-on-Prices-Evidence-from-Ethiopia.pdf#page=2) estimate a peak drought effect on Ethiopian grain prices of 12% before 2005 and 4% afterward. | Timing after harvest, market access and relief | Infrastructure investment was selective. Other changes could explain part of the decline. |

### A modern test before using this in 2050

1. **Check coverage.** Start with [FAO's crop stress and market price data](https://www.fao.org/giews/data-tools/en).
   Match crop, harvest calendar, producing region, retail market, grade, currency and units.
   Audit gaps, publication delays and revisions. Locate independent evidence of trading partners,
   routes and supply capacity. Leave unknown links unobserved.
2. **Freeze the prediction date at harvest.** Predict the local retail price of a staple three
   months later. Use only inputs available at the cutoff. If vintage data cannot be recovered,
   label the result a retrospective reconstruction.
3. **Compare three forecasts.** Start with recent prices and seasonality. Add local crop stress.
   Then add pre-existing access to suppliers and stress in those suppliers' growing areas.
   Test the extra value of the last step. Keep later years, entire countries and shared drought
   episodes out of training in separate tests.
4. **Report failures.** Compare average absolute errors in percentage changes, errors during
   the worst shortages and uncertainty across episodes. Check whether results survive removing
   any one country. If the extra information fails, retain the simpler forecast. Where evidence
   is scarce, keep the mechanism available for explicitly conditional scenarios.
5. **Connect to households.** Record who can afford the food that arrives. Falling farm income
   can hurt households even when shops have ample grain. Test food access, health and political
   consequences separately before linking them to prices.

The [agent experiment](actors.md) can later test decisions about releasing reserves or buying
abroad. The engine must deduct shipments from exporters, track delivery time and prevent a buyer
from spending the same funds twice. The same questions apply to energy and chips. Each needs
its own evidence about substitutability and recovery times.

## Second study — what happens to workers after automation?

Use earlier waves of job displacement to study how workers might adapt to advanced AI.
Track workers already in an occupation separately from the next generation entering work.

- [Feigenbaum and Gross on telephone switching](https://www.nber.org/papers/w28061)
  found that young women entering affected US labour markets found work in other occupations.
  A decade later, former operators were more likely to have moved to lower-paying occupations
  or stopped working. Aggregate employment can conceal persistent losses among displaced workers.
- [Acemoglu and Restrepo on industrial robots](https://www.nber.org/papers/w23285)
  compare US local labour markets with different exposure to robots. Test whether local
  employers outside the affected industry can absorb workers who lose jobs.

For each historical episode, record which tasks became cheaper, how fast firms adopted the
technology, changes in demand for the product, and which occupations were still hiring.
Compare displaced workers with similar workers in less exposed places. Check earnings, job
quality, time without work and workforce exits after one, five and ten years where observed.
Track entrants separately. Distinguish retirement, caregiving and involuntary loss of work.

For AI, test whether the occupations that would usually absorb displaced workers are themselves
automated before those workers can retrain. Vary that timing explicitly. Beyond the range of
historical experience, publish conditional outcomes. The historical cases cannot establish a
probability of superintelligence. Connect deployment to the cost, power and construction time
of the equipment required. See [the energy study](energy.md).
