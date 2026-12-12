# Supply chains

Six selected input diagrams share the definitions in [trade](sources-trade.md) and [physical balances](sources-balances.md). A line records an example input or use documented by its linked source. An arrow has no quantitative weight. Links represent processes and can skip intermediate steps. They cannot establish that the same material crossed successive borders, what fraction goes to a particular use, or how output would respond to a disruption.

## Reproduction

The annual six-digit file uses the [same pinned CEPII archive](sources-trade.md), retrieved 11 December 2026. Data credit goes to CEPII BACI HS22 v202601, Gaulier and Zignago (2010), under Etalab 2.0. Read its six-digit descriptions directly from the release. All conversions, reuse, territorial caveats and revisions in the trade register apply. Run the normal atlas refresh or, from the pipeline directory, run the following against the same archive.

```sh
uv run python -m doom_pipeline.networks --cache "$ATLAS_CACHE/doom-trade"
uv run python -m pytest -q tests/test_networks.py
cd ..
node --experimental-strip-types --test tests/chains.test.ts
```

The importer verifies the archive hash and retains one tuple of exporter, importer and integer US dollars per selected product and year. It rejects duplicate or domestic routes, missing product-years and nonpositive or fractional dollars. The annual 2022–24 file is available at [/chains.json](https://doomanalysis.com/chains.json). The table shows exporters with a positive 2024 record and each such area's earlier share where present. Every year's denominator includes all exporters that year. The top-three share sums the three largest supplier values before dividing by the world total. An independent decimal sum of the raw file reproduces all 36 product-year values to the nearest dollar. The 2024 figures are provisional.

* An area's export share equals its recorded exports divided by all recorded exports for that code and year. Each bilateral value enters once. The leading buyer takes the highest dollar value from that exporter, with ties broken by code. Buyer share divides that flow by the area's exports.
* A physical share divides one national observation by its publisher's world observation for the same year, field and unit. Only atlas places whose latest balance matches that year and has the field enter the ranking. The share of measured places may sum to less or more than 100% due to coverage, revisions or rounding. No missing value is replaced.
* The diagram keeps national output and export values separate. HS 848620 spans chipmaking machinery. HS 848640 includes mask, assembly and handling equipment. HS 381800 covers doped electronic materials. None measures advanced lithography or AI chip capacity. HS 8542, HS 8471 and HS 8507 cover integrated circuits, computing equipment and batteries for any use. Retain the publishing area's label for S19.
* Other selected HS6 codes cover photovoltaic modules (854143), large liquid dielectric transformers (850423), anhydrous ammonia (281410), alumina (281820), refined copper wire up to 6 mm (740819), insulin and salts (293712), insulin medicines (300431), syringes (901831) and MRI equipment (901813). Never add a subset to a parent heading. None of the medical products measures patient access or clinical outcomes.
* Physical quantities may include estimated or imputed observations. The links open the exact national balance for its unit, source and status where available. Agricultural withdrawals include more than grain farming. Electricity demand includes all sectors. Feedstocks such as coal and gas also have other uses.

## Oil

[Oil](https://doomanalysis.com/chains/oil/) uses the existing EIA and CEPII imports. Read `oil.crude` from the 2025 physical balance. The EIA estimate includes lease condensate and excludes the other components of total liquids. The US share divides 13,661.9336712329 by 84,675.4611913024 thousand barrels per day. Dry gas output covers all uses. The [EIA refinery fuel tables 10a and 10b](https://www.eia.gov/petroleum/refinerycapacity/table10.pdf) document gas as a fuel and as an input to hydrogen production at US refineries in 2025.

The two export nodes use the four-digit headings in the 2024 trade file. World exports are $1,324,233,105,656 for HS 2709 and $883,642,898,355 for HS 2710. The latter includes preparations and waste oils. Keep dollars separate from barrels. The EIA documents [domestic processing and exports](https://www.eia.gov/tools/faqs/faq.php?id=268&t=6) and [refining imported crude and exporting products](https://www.eia.gov/tools/faqs/faq.php?id=32&t=11). Re-exports and storage prevent tracing individual flows.

The site example takes the first row of the [EIA ranking of US refineries](https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-refinery-rankings.php), reviewed 12 December 2026 under the [EIA reuse policy](https://www.eia.gov/about/copyrights_reuse.php). On 1 January 2026 Motiva Enterprises LLC, Port Arthur, Texas, had 656,400 barrels per calendar day of operable atmospheric crude distillation capacity. The corporation column lists Saudi Aramco. Retain the date and calendar-day basis when checking this figure. No throughput, facility suppliers, customer identities or national shares follow from this row.

The [EIA input and output examples](https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-inputs-and-outputs.php) support the three fuel branches. Rebuild [world consumption](stories.md#two-oil-questions) from the 3 December 2026 EIA release. Select `gasoline`, `distillate` and `jet` in the latest annual row of [oil.json](https://doomanalysis.com/oil.json), currently 2025. Divide thousand barrels/day by 1,000 for million barrels/day. These derived series include all sources. No refinery yield or production split is assumed.

## Other evidence beyond the statistical files

Reviewed 12 December 2026. The four reference figures below transcribe published facts at their original precision. They are separate from country rankings. The sources do not publish interchangeable national panels for these measures here. Check the original reports before revising any one of them.

* [OECD, The chip landscape, p. 13, figure 1](https://www.oecd.org/content/dam/oecd/en/publications/reports/2025/12/the-chip-landscape_27ef5d87/02dbd028-en.pdf#page=14) identifies China, Chinese Taipei, Korea, Japan and the United States as accounting for 87% of in-production wafer capacity in September 2025. All process nodes. The underlying commercial fab records are outside this dataset.
* [US CHIPS Program Office, Vision for Success, p. 4](https://www.nist.gov/system/files/documents/2025/01/10/The%20CHIPS%20Program%20Office%20Vision%20for%20Success%20-%20Two%20Years%20Later.pdf#page=4) reports about 3% of advanced packaging capacity in the US. January 2025 is the report vintage. It gives no separate observation date.
* [IEA, Energy and AI, executive summary](https://www.iea.org/reports/energy-and-ai/executive-summary), 2025, CC BY 4.0, estimates global data centre electricity use at about 415 TWh for 2024, including US 45%, China 25% and Europe 15%. AI-only demand is unavailable here.
* [WHO, 14 January 2023](https://www.who.int/news/item/14-01-2023-close-to-one-billion-people-globally-are-served-by-health-care-facilities-with-no-electricity-access-or-with-unreliable-electricity) estimates nearly one billion people served by health facilities with unreliable or absent electricity in low- and lower-middle-income countries. Survey years vary.

All remaining references are process links in `src/atlas/chains.ts`. They support specific arrows, with each source shown on both connected stages. The crop example uses the Indian case in FAO table 13 and supplies no global crop input factors. No qualitative selection enters a numeric score or forecast.
