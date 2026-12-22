# Energy, technology and the cost of living

Working draft · 13 December 2026

The starting hypothesis is that environmental constraints, especially the price and
availability of energy, strongly limit prosperity. New extraction technology can extend
recoverable supplies. Substitution and efficiency can reduce fossil fuel use, while lower
costs can stimulate demand. Test the strength of these effects. The sources below inform
research design only. They do not change the live model.

## First question for France

How far could France reduce fossil fuel use by 2050 while preserving or improving the
[living conditions](prosperity.md) of ordinary households? Track energy used abroad to make
imports separately, so closing a factory and buying its output overseas is visible.

In metropolitan France in 2024, fossil fuels supplied about 56% of final energy and electricity
27%, according to [RTE](https://analysesetdonnees.rte-france.com/bilan-electrique-2025/electrification).
Track electricity alongside direct uses of fuels, including transport and industrial heat.
Keep non-energy uses such as chemical feedstocks in a separate material balance.

## What the simulation needs

1. **Extraction.** Track geological resources, technically recoverable volumes, commercial
   reserves and annual production capacity separately for each fuel. [USGS](https://www.usgs.gov/faqs/what-are-technically-recoverable-oil-and-gas-resources)
   defines technical recovery independently of cost. New methods can improve recovery while
   depletion raises costs elsewhere. Track development delays, decline of existing fields,
   energy spent on extraction and delivery, trade routes and emissions. Let prices move both ways.
2. **Equipment.** For each use, track the installed stock, annual additions, retirements and
   conversion efficiency. A household needs both electricity and a way to turn it into heat.
   Record who can finance the switch and how many installations can be completed in a year.
3. **Supply chains.** Separate imports of fuel, which existing plants continuously consume,
   from imports of equipment, which constrain construction and replacement. Model spare parts,
   alternative suppliers and lead times. A halt to panel deliveries need not stop an existing
   solar farm. Apply the same distinction to nuclear fuel, components and maintenance.
4. **Reliability.** Compare portfolios against the same hourly demand, weather and reliability
   standard. Include generation, financing, fuel, networks, reserves, storage losses, curtailment,
   outages, maintenance and retirement. Count each cost once. Track both battery power and
   stored energy across consecutive hours. Check what neighbours can actually export during
   shared shortages. [RTE's proposed comparison](https://assets.rte-france.com/prod/public/2026-04/RTE-Reactualisation-FE-2050-consultation-publique-2026-propositions-detaillees.pdf#page=59)
   uses a common reliability target across mixes.
5. **Households and firms.** Follow warmth, mobility, goods, hours without service and income
   left after essentials. Track capacity lost, imports substituted and jobs displaced in industry.
   Test whether useful services explain prosperity better than gross energy use per person.

## Why local costs matter

[IRENA, figure 1.14](https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2025/Jul/IRENA_TEC_RPGC_in_2024_2025.pdf#page=44)
reports the following 2024 utility-scale solar figures. These are averages for new projects.

| Market | Installed USD per kW | Capacity factor | Levelised generation cost, USD per MWh |
|---|---:|---:|---:|
| China | 591 | 17% | 33 |
| Germany | 593 | 11% | 59 |

Installed capacity can cost roughly the same while annual output and financing differ.
Neither row prices a firm electricity supply. Use local inputs for France. Compare mixes with
different shares of nuclear, solar, wind, hydro, storage, flexible demand and imports under
the same assumptions about lead times, financing and weather. Vary those assumptions in turn.

## German winter test — can the system cover a difficult week?

Keep payments, physical generation and the cost of reliability separate.

- [Bundestag research service, table 1](https://www.bundestag.de/resource/blob/1244344/WD-5-0015-0003_kostenfaktor_energiewende.pdf#page=11)
  lists annual payments under the Renewable Energy Sources Act (EEG). Summing the rounded
  2008–2024 entries gives about €331.6 billion. Payments include remuneration for electricity.
  Calculating the additional cost of the transition requires a comparison with an alternative
  system supplying the same demand at the same reliability.
- [Destatis, preliminary 2025 figures](https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/03/PD26_073_43312.html)
  puts coal at 22.1% of domestically generated power fed into the public grid.
- [German regulators' winter investigation](https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/Aktuelles/Strompreis/Preisspitzen_Untersuchung_e.pdf?__blob=publicationFile&v=4#page=3)
  found full use of available coal and lignite plants serving general demand during the most
  expensive hours of 6 November and 12 December 2024. Supply remained secure.

First replay those hours and surrounding days. Check imports, dispatch, stored energy and
remaining capacity against observations. Then run a separate hypothetical week of low wind
and solar across interconnected countries. Carry actual storage balances into the week, allow
recharging only from available power, and check the system can recover afterwards.

For illustration, a steady residual shortfall of 20 GW for 168 hours requires 3.36 TWh
delivered. A charged four-hour battery fleet rated at 20 GW delivers 0.08 TWh before depletion.
Without recharging, the week needs 42 times that usable energy capacity at the same power.
Actual shortfalls vary hourly. Compare combinations of storage, demand shifts, spare generation,
fuel stocks, transmission and additional construction. Include fixed costs of rarely used plants,
fuel saved in ordinary hours and contract costs of shifting demand. Report annual system cost,
peak unmet power, total energy unserved, hours of interruption and emissions. Stress-test
alternative mixes against outages of large generators and fuel disruptions as well.

## Rebound

Calculate energy needed for the original service level with new equipment. Then let demand
respond to the changed price per service. Track spending of the remaining savings in other
sectors. Include the energy those sectors consume once. If the demand model already captures
that response, applying a separate rebound multiplier would double count it.

Illustration only. A service requires 100 energy units. A technical change cuts energy per
service by 40%. Fixed demand would require 60 units. If demand rises 25%, use becomes 75.
Actual savings are 25 units. The rebound is 15 of the 40 expected savings, or 37.5%.
The household receives more service as well. Estimate responses separately by sector and
income group and report uncertainty. [UKERC evidence review](https://ukerc.ac.uk/publications/the-rebound-effect-an-assessment-of-the-evidence-for-economy-wide-energy-savings-from-improved-energy-efficiency/).

## First experiment

Start with residential heating. Replay winters with observed weather and equipment stocks.
Compare heating demand at fixed comfort with a model allowing households to heat more rooms
or raise temperatures after efficiency improvements. Validate against held-out winters and
regions using fuel use, hourly electric peaks, bills and reported difficulty staying warm.
Measure comfort separately because lower bills could also mean colder homes. If the required
household observations are missing, report bounds rather than inferring comfort from meter data.

Then test a cold spell during a fuel price shock. Can households afford heat, can the grid
deliver enough power, and how long does replacing equipment take? Validate detailed hourly
runs before using faster approximations across many futures. This experiment covers one
service. Freight, industrial heat and computing need separate tests.
