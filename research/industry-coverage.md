# Industrial materials and supply chains

The comparison year is 2024. The diagram shows selected production routes and uses.
Country selection changes the observations at each stage. A line gives no quantity and
does not establish that one domestic industry buys from another.

## Data behind the charts

- [USGS Minerals Yearbook, international reports](https://data.usgs.gov/datacatalog/data/USGS%3A6a8490171ba49b3133cd8055) plus [US figures](https://data.usgs.gov/datacatalog/data/USGS%3A69837e43b66b01367d7ec7c7) cover hydraulic cement and the aluminium chain for 2021–24. Sum the reporting countries, including estimates. Count primary metal only. Add separate grades within a country. Prefer Guinea’s dry bauxite series, omit Indonesia’s wet-only series and retain observations with unspecified moisture. The US withholds mine tonnage. Compare with the rounded USGS world totals as a check.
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

## Transport

The comparison year belongs to each measure. World Bank series cover [rail networks](https://data.worldbank.org/indicator/IS.RRS.TOTL.KM) and traffic through 2021, [registered carriers](https://data.worldbank.org/indicator/IS.AIR.PSGR) through 2023 and [container movements](https://data.worldbank.org/indicator/IS.SHP.GOOD.TU) through 2024. The rail aggregate sums reporting countries. The UIC regional figures use a separate survey. Port throughput counts a transshipment on unloading and reloading.

[OICA](https://oica.net/wp-content/uploads/2025/10/By-country-region-2024.pdf) gives vehicle production for 2019 and 2021–24, with coverage varying by manufacturer country. The [IEA sales share](https://ourworldindata.org/grapher/electric-car-sales-share) includes plug-in hybrids. HS 870380 covers electric-only passenger vehicles within 8703. The four equipment markets reuse the 2022–24 BACI files. UN international aviation and marine bunkers appear as positive quantities supplied.

[Country dependencies](https://zenodo.org/records/19663059) use revised model estimates for 2022. Divide each value by maritime trade in the same direction. Do not sum overlapping passages. One export value for the British Virgin Islands via Mona exceeds the maritime total and is omitted. [PortWatch crossings](https://www.arcgis.com/home/item.html?id=3da2b9ca97684916b75c4013f95d18ab) sum vessel transits in each calendar year from 2019 through 2025. The [port directory](https://www.arcgis.com/home/item.html?id=acc668d199d1472abaaf2467133d4ca4) supplies up to three ports per country by average calls and up to five preceding and following ports by capacity. Arcs connect calls without inferring the cargo route.
