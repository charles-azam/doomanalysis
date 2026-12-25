# Industrial materials and supply chains

The comparison year is 2024. The diagram shows selected production routes and uses.
Country selection changes the observations at each stage. A line gives no quantity and
does not establish that one domestic industry buys from another.

## Data behind the charts

- [USGS Minerals Yearbook, international reports](https://data.usgs.gov/datacatalog/data/USGS%3A6a8490171ba49b3133cd8055) plus [US figures](https://data.usgs.gov/datacatalog/data/USGS%3A69837e43b66b01367d7ec7c7) cover hydraulic cement and the aluminium chain for 2021–24. Sum the reporting countries, including estimates. Count primary metal only. Add separate grades within a country. Prefer Guinea’s dry bauxite series, keep Indonesia’s wet-only series because it has no dry one, and retain observations with unspecified moisture. The Summaries print the same 9.9 Mt for Indonesia under dry tonnes. The US withholds mine tonnage. Compare with the rounded USGS world totals as a check.
- Iron ore output uses the same two USGS files for 2021–24. World Steel Association tables group Russia with Ukraine and Kazakhstan, and Iran with the Middle East, so their national ranks skip some of the largest producers. Count usable ore by gross weight. Drop crude ore where usable ore is listed, iron content, and pellets made from imported ore in Bahrain and Oman. New Zealand reports iron content only. A reported 2024 figure in the Summaries replaces a Yearbook estimate, which applies to Ukraine (54.7 Mt instead of 40 Mt). Ore imports and crude steel stay with World Steel.
- Copper uses the same mine and refinery series as Critical minerals. Country coverage is much narrower than trade coverage. Missing countries may be included in the world figure. Copper in concentrate, the mass of scrap and the value of ore imports answer different questions.
- [BACI HS22](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) gives annual trade, 2022–24. The 2024 partner tables sum current US dollars per flow. Weights exclude missing quantities. An absent flow remains blank. The cement total excludes clinker. Copper cathodes are a subset of HS 7403. Plastics uses all HS 3901–3914 headings for primary forms. This customs basket and Plastics Europe’s global production definition have different scopes.
- The kiln and smelting examples apply external reference intensities to observed output. The resulting heat and electricity figures are comparisons. They cannot establish actual fuel consumption or domestic sourcing.

## Research backlog

1. Find consistent country-level polymer production by resin, with the primary versus recycled split. Keep trade separate until definitions and geographic coverage match.
2. Seek annual clinker production, clinker ratios, kiln fuels and cement-grade slag volumes. Account for clinker trade before estimating domestic heat.
3. Add metered smelter electricity, secondary metal production and imported scrap recovery yields where the coverage is clear.
4. Quantify copper in concentrates and semis by grade. Test whether mine, scrap and refined flows can be reconciled after stock changes.
5. Seek industry input-output accounts and physical use tables before giving any connection a numerical weight. Preserve the differences between gross product mass, contained metal, energy and value.

## Power and storage

All four pages use 2024 as their comparison year. [UN Statistics](https://unstats.un.org/unsd/energystats/data/) supplies gross electricity by source. [Solar](https://ourworldindata.org/grapher/installed-solar-pv-capacity) and [wind](https://ourworldindata.org/grapher/cumulative-installed-wind-energy-capacity-gigawatts) capacity use IRENA via Our World in Data. The UN extract and IRENA give materially different solar capacity for China. Keep their denominators separate and investigate coverage before deriving capacity factors.

BACI measures the customs value of products crossing borders. Fresh fuel elements, photovoltaic modules, wind generating sets and lithium-ion batteries each have a dedicated six-digit category. Trade in converters, magnets and motor parts covers multiple industries. The battery ranking covers all uses. The vehicle chart uses the energy capacity of packs installed in newly registered vehicles.

[Fraunhofer ISE Energy-Charts](https://api.energy-charts.info/) provides net public generation and load. Complete windows start at midnight UTC in each country's local-calendar 2024 file. Windows may overlap. The figure compares wind plus solar output with demand before adding other power sources or adjusting for exports. A full storage sizing study would need joint regional weather, interconnectors, dispatch, recharge constraints and losses.

The electricity generation and nickel rankings come from Wikipedia tables that give each country its own latest year. `npm run tables` keeps the year of each row. The page states the range, prints the year beside a country when it differs from the year of the world total and divides by that total. Nickel's “2022/24” is the source's own label.

## Oil and gas

The US figures read by hand from the EIA are in [fuel-markets.ts](../src/data/atlas/fuel-markets.ts), one table and one date each. Chokepoints use the [page updated on 3 March 2026](https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints), and refiners the [table of 1 January 2026](https://www.eia.gov/petroleum/refinerycapacity/archive/2026/table5.pdf). The [liquefaction file](https://www.eia.gov/naturalgas/data.php#imports) comes out every quarter. Use its baseload column. In the Q3 2026 edition the peak of Corpus Christi Stage 3 is 16.22 million tonnes a year, while the note of the same file gives seven trains of 1.64.

## Transport

The comparison year belongs to each measure. World Bank series cover [rail networks](https://data.worldbank.org/indicator/IS.RRS.TOTL.KM) and traffic by country through 2021, [registered carriers](https://data.worldbank.org/indicator/IS.AIR.PSGR) through 2023 and [container movements](https://data.worldbank.org/indicator/IS.SHP.GOOD.TU) through 2024. China has no rail freight after 2019, South Korea has no passenger traffic after 2019, and Japan and Germany have none after 2020, so the map compares rail traffic in 2019 and network length in 2021. The [UIC time series](https://uic.org/media-files/2026-10/Table_2024.pdf) gives the world totals and regions for 2004–2024. A sum of the World Bank countries fell from 10,823 to 7,392 billion tonne-km between 2019 and 2020 when China left it. UIC’s total went from 11,344 to 10,899. The countries do not add up to the UIC world. Port throughput counts a transshipment on unloading and reloading.

[OICA](https://oica.net/wp-content/uploads/2025/10/By-country-region-2024.pdf) gives vehicle production for 2019 and 2021–24, with coverage varying by manufacturer country. The [IEA sales share](https://ourworldindata.org/grapher/electric-car-sales-share) includes plug-in hybrids. HS 870380 covers electric-only passenger vehicles within 8703. The four equipment markets reuse the 2022–24 BACI files. UN international aviation and marine bunkers appear as positive quantities supplied.

[Country dependencies](https://zenodo.org/records/19663059) use revised model estimates for 2022. Divide each value by maritime trade in the same direction. Do not sum overlapping passages. One export value for the British Virgin Islands via Mona exceeds the maritime total and is omitted. [PortWatch crossings](https://www.arcgis.com/home/item.html?id=3da2b9ca97684916b75c4013f95d18ab) sum vessel transits in each calendar year from 2019 through 2025. The [port directory](https://www.arcgis.com/home/item.html?id=acc668d199d1472abaaf2467133d4ca4) supplies up to three ports per country by average calls and up to five preceding and following ports by capacity. Arcs connect calls without inferring the cargo route.

## Medicine and health care

The page joins customs trade to health outcomes. They have different units, different years and
different meanings, and the page never divides one by the other.

- [BACI HS22](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) 2024 only. Medicine exports and imports sum the six headings of HS chapter 30. Antibiotics and hormones in bulk (HS 2941 and 2937), reagents (3822) and devices (9018, 9021, 9022) are reported beside the chapter and never added to it. Values include re-exports, and transfer prices inside one company pass through customs records. A country of export is not a place of manufacture.
- World Bank indicators: current health spending per person and the household out-of-pocket share end in 2023 with about 190 reporting economies; DTP3 coverage, deaths before five and life expectancy reach 2024. Spending is in current US dollars at market exchange rates and is not adjusted for what a dollar buys locally.
- Physicians and hospital beds per 1,000 people were left out. The latest year with broad coverage is 2018 for physicians and 2016 for beds; a single recent year covers about half of the atlas.
- [FDA drug establishment registrations](https://www.accessdata.fda.gov/scripts/cder/drls/default.cfm) (22 December 2026) count registered sites whose operations list API manufacture: 2,528 of 10,468. [EDQM certificates of suitability](https://extranet.edqm.eu/publications/recherches_CEP.shtml) count valid chemical certificates by holder country: 7,184 over 1,133 monographs. Both count permissions, not tonnes, and a certificate holder need not own the factory.
- [WHO Global Vaccine Market Report 2026](https://www.who.int/publications/m/item/2026-who-global-vaccine-market-report) gives 2025 manufacturer shares by dose and by value. [OECD medical technology availability](https://sdmx.oecd.org/public/rest/data/OECD.ELS.HD,DSD_HEALTH_REAC_HOSP@DF_MED_TECH/all?startPeriod=2017) gives CT scanners per million people; each country keeps its own latest year, and some values are estimated or provisional.

Open questions: no public series gives production volume by active ingredient or by country; no
uniform series gives vaccine or device output; and nothing here measures how fast one supplier could
replace another.

## Housing

Each measure keeps its own year, unit and population. [The importer](../scripts/industry-housing.py) lists every address.

| Measure | Source | Coverage |
| --- | --- | --- |
| House prices after inflation, 2015–25 | [BIS](https://data.bis.org/topics/RPP) | 57 places |
| Price to income and rents, 2015–25 | [OECD house prices](https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_AN_HOUSE_PRICES%40DF_HOUSE_PRICES&df[ag]=OECD.ECO.MPD) | 36 places |
| Rent burden, 2017–24 | [OECD Affordable Housing Database](https://oe.cd/ahd) | 41 places |
| Cost overburden and overcrowding, 2024–25 | [Eurostat](https://ec.europa.eu/eurostat/databrowser/view/ilc_lvho07a/default/table?lang=en) | 34 places |
| Slum housing, 2024 | [UN-Habitat](https://unstats.un.org/sdgs/metadata/files/Metadata-11-01-01.pdf) | 173 places |
| Homes completed, 2022–25 | 21 statistics offices | 21 places |
| Construction jobs, 2024 | [ILO modelled estimates](https://ilostat.ilo.org/) | 175 places |
| Construction output, 2024 | [UN national accounts](https://unstats.un.org/unsd/snaama/) | 209 places |

Open items: yearly completions for France, Japan, Italy and Spain on a definition that matches the others, rents asked for new leases, homelessness, construction output of homes apart from other buildings, and building costs outside the United States.

## Country economies

The profile and dependencies views use the atlas list of 221 economies. Source coverage varies.

- [World Development Indicators](https://databank.worldbank.org/source/world-development-indicators) and ILO modelled employment series cover 2000–25. Sector shares divide by the sum of agriculture, industry and service value added. GDP also includes net product taxes. Estimated workers equal labour force × (1 − unemployment rate) × sector share. Real productivity uses the published constant-dollar series indexed to its first common year. A complete sector and employment comparison exists for 180 economies.
- Output ranks compare 42 physical series in 2024 across 218 economies with positive observations. Potash uses USGS mine output for the 12 countries it lists. FAO marks each fertilizer and crop figure as official, estimated or imputed. An imputed output says so and shows no change since 2019. The crop files keep the flag for 2024 only. Equal values share a rank. The industry pages supply denominators and sources. Change compares volume with 2019. Port traffic counts container moves. These quantities overlap and have different units.
- [Fortune Global 500](https://www.fortunechina.com/fortune500/c/2026-07/28/content_475298.htm) reports company-wide fiscal 2025 results in the 2026 edition. Its geography groups Hong Kong with China. The directory covers 36 economies. Profit margin divides profit by revenue.
- [IMF WEO October 2026](https://data.imf.org/Datasets/WEO) revenue, spending, balances and debt end at the last actual year for each series, through 2025. External accounts use World Bank balance of payments series in USD. Services balance subtracts imports from exports. Shares use same-year GDP. Customs trade and the balance of payments have different coverage and valuation.
- [BACI HS22](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) supplies import records for 211 economies. BACI has no Taiwan entry. The Economy pages show its code 490, “Other Asia, nes”, as Taiwan, following [UN Comtrade](https://uncomtrade.org/docs/taiwan-province-of-china-trade-data/). Trade of unspecified Asian territories could also fall there. The industry pages keep the BACI label. For each four-digit heading in 2024 the map counts the trade with its leading partner only if the share exceeds half. Its denominator includes all headings and all partners. The table follows that same partner through 2022 and 2023, including zero where another partner traded but the current leader did not. No trade leaves the share undefined. Concentration alone says nothing about substitution or domestic output.
- [FAO food balance sheets](https://www.fao.org/faostat/en/#data/FBS) give 98 items across 181 economies with reported 2024 domestic supply. The ten-year series retain estimates, processing, feed, losses and stock movements. Customs links open related headings with different coverage. Net imports divided by domestic supply can be negative or exceed 100%. Power and fertilizer supply use output plus imports less exports. For energy only, a single unreported direction counts as zero, marked with an asterisk. Maritime estimates use the separate 2022 transport study above.
