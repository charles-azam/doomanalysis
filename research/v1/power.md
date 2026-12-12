# Can power plants keep up with data centres?

[Power](/power/) asks what construction pace would cover a specified extra grid load. One run tracks a single place, or the publisher’s world aggregate. Each run keeps operating plants, retirements and unfinished projects from one year to the next. A gap means annual demand exceeds modeled supply at the assumed utilisation. Headroom means potential output exceeds annual demand. Neither measure resolves reliability at any particular hour.

## Rebuild and attribution

Use the repository dependencies from `npm ci` for the ISO directory. Keep a copy of the exact source file in the cache. A changed upstream file will fail the hash check.

```sh
(cd pipeline && uv run python -m doom_pipeline.power --cache "${ATLAS_CACHE:-${TMPDIR:-/tmp}/doom-atlas}/atlas-balances")
node --experimental-strip-types --test tests/power.test.ts
```

* U.S. Energy Information Administration, [International Energy Statistics](https://www.eia.gov/international/data/), [annual electricity CSV](https://www.eia.gov/international/data/csv/electricity_annual.csv), file modified 19 November 2026, retrieved 12 December 2026. [EIA reuse terms](https://www.eia.gov/about/copyrights_reuse.php). Only rows with the U.S. EIA named as source enter the extract.
* Raw SHA-256 `d1830e20b062c8d67dc50c62117c5dc0fc73579ce57593c6bba77829a0b93b26`. The pinned `src/data/atlas/power.json` has SHA-256 `7f7ae955692abb2f877694c45f356d3913cec71cfd2c03c69a452ae9aa7118d8`.
* IEA (2026), [Key Questions on Energy and AI](https://www.iea.org/files/3179f7f8-01f6-4dd6-bffa-c9f7b73f1dc9/KeyQuestionsonEnergyandAI.pdf#page=17), Paris, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its 485 TWh estimate covers global data-centre consumption across workloads in 2025. The experiment adds demand upstream of distribution losses. It uses no estimate of the AI share. The existing fleet already supplies existing data centres.

## Coverage and checks

[Source extract](/power.csv) has 5,515 area-years from 2000 to 2025 across 218 labels including World. Read unrounded values, annual electricity only. Million kW equals GW. Billion kWh equals TWh. Keep blanks, exclude no-data and included-elsewhere records, and retain the fields EIA flags as time-series estimates (73 rows). A missing flag cannot establish direct observation. Reject unknown notes, duplicate keys and nonfinite numbers. With all five flows present, check generation plus imports minus exports against consumption plus distribution losses to 0.000001 TWh.

Use the EIA geography label with a reviewed alias list in `pipeline/doom_pipeline/power.py`. Exclude the former Netherlands Antilles and former Serbia and Montenegro, Sudan and South Sudan before 2012, Wake Island, U.S. Pacific Islands and Antarctica. Country runs stay separate and may have overlapping or incomplete geographic coverage. The WLD baseline uses the EIA total of 10,512.01 GW and 31,827.22 TWh generated in 2025.

209 countries and territories plus WLD have positive 2020 and 2025 capacity, usable 2025 generation and positive demand. Generation must be positive and within the annual hours bound of 8,760 hours or 8,784 in leap years. This is a conservative screen because year-end capacity can differ from capacity operating during the year. Tonga fails with 1.0664 TWh on 0.034867 GW. ESH, FSM, GLP, GUF, MTQ, REU and TUV lack qualifying inputs. Gaps within the five-year interval stay open, including India’s 2021 capacity.

Use consumption plus losses as initial demand D. Where needed use generation plus imports minus exports if both flows exist. Implied net imports M equal D minus generation G. Nigeria’s 2025 import field stays blank even though the balance implies net exports of 2.31688 TWh. At world scope set D equal to G and M to zero. A domestic run holds net imports fixed and caps net exports at generation. Show any unshipped exports separately. Independent runs do not clear a joint trade network.

## Construction and demand

Hold the 2025 baseline constant through 2026. These are adjustable stress assumptions. Defaults have no assigned probability.

* Assume retention s = 0.98 for the historical calculation. Infer constant gross annual commissioning from capacity K as `A = max(0, (K2025 − s⁵ K2020) / (1 + s + s² + s³ + s⁴))`. The floor binds in nine cases. Two endpoints cannot identify true retirements or construction. Assume A GW commissioned in each of 2027–29 from projects already under way.
* Start an additional fixed share of 2025 GW each year from 2027 (default 5%). Commission these starts after a whole number of years (default three). A 2027 start would first generate in 2030. Changing the delay leaves inherited projects untouched. Early completions can overlap, or the queue can go empty.
* Retire the selected fraction of opening GW (default 2%) from original and new plants. Add completions for a full model year. Original GW produce at G2025 / K2025 TWh per GW. New GW use that same yield unless given a separate utilisation fraction u, in which case output per GW equals 8.76 × u TWh. This constant annual yield abstracts from leap years and changes in dispatch.
* For year t counting from one in 2027, demand equals `D × ((1 + growth)^t + load × min(1, t/5))`, with default fractions of 0.01 annual growth and 0.10 additional data-centre load. The load stays flat after 2031. A fixed TWh ramp leaves efficiency and workloads unspecified.
* At each horizon run zero and one percentage point of annual starts. Generation is linear in starts plus a fixed intercept. Divide positive remaining demand after the zero-start run and fixed exchange by the incremental generation from one point. If that gain is zero and demand remains uncovered, no increase in starts can close the gap that year. The maximum rate over the path covers every year. For the doubling test, replace 2050 demand by twice D plus the additional load. These are physical requirements with no financing or maximum build constraint.

In the world example, annual starts of 0%, 5% and 10% give about 23,783, 51,293 and 78,803 TWh of potential generation in 2050 against 43,595 TWh demand. The required annual starts are 3.60% of 2025 GW to cover demand and 7.83% to double the initial supply after the extra load. These results depend on utilisation. The experiment omits peak loads, renewable coincidence, storage, network bottlenecks, materials, labour, fuel, costs, cancellations and policy responses.

## Retrospective test

[Matched cases](/power-test.csv) exclude WLD. At each origin in 2015–24, require a valid baseline plus usable capacity and generation five years earlier. Continue the inferred commissioning pace with 2% retirement and frozen output per GW. Score one, three and five years ahead through 2025 when the target pair is usable. Compare with repeating the origin and extending the prior five-year linear change separately for each measure, floored at zero. The known-capacity diagnostic uses the actual future GW multiplied by origin yield. It deliberately looks ahead to isolate errors from yield.

| Horizon | Scored / eligible | Measure | Fleet | Repeat | Linear | Known capacity |
| --- | --- | --- | --- | --- | --- | --- |
| 1 year | 2,064 / 2,069 | GW | 3.04% | 5.45% | 2.98% | — |
| 1 year | 2,064 / 2,069 | TWh | 2.80% | 4.18% | 2.76% | 4.18% |
| 3 years | 1,644 / 1,652 | GW | 7.81% | 14.43% | 7.48% | — |
| 3 years | 1,644 / 1,652 | TWh | 5.42% | 9.92% | 5.17% | 9.37% |
| 5 years | 1,236 / 1,243 | GW | 11.94% | 21.97% | 11.31% | — |
| 5 years | 1,236 / 1,243 | TWh | 7.73% | 15.34% | 7.78% | 14.45% |

Each error is the sum of absolute misses divided by the sum of observed values on identical rows. Large systems dominate. The model beat persistence in 653 of 1,236 five-year generation cases. China in 2025 had the largest five-year miss in TWh. From 2020 the model gave 9,942 TWh against 10,696 TWh observed. Applying 2020 yield to actual 2025 capacity gave 13,609 TWh. Capacity and utilisation errors can offset each other.

Linear trend beat the fleet on capacity at every horizon. The generation comparison shows little advantage over trend. Windows overlap, countries share shocks and the source includes later revisions. These checks cover only short-run continuation of capacity and generation. They cannot establish lead times, retirements, demand, data-centre growth or accuracy through 2050.
