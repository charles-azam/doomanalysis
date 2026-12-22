# Planet · Climate, water, land and emissions

December 2026 release. The world list contains 221 economies. Each series has its own reporting areas, dates and units. A missing value stays missing. The data are separate from the simulation.

The [file guide](../public/atlas/earth/readme.txt) and [water storage guide](../public/atlas/earth/storage/readme.txt) identify the source editions, terms, grid geometry, units, reserved codes and corrections. See [resources](resources-coverage.md) for fishing, mining, fuels and energy, [society](society-coverage.md) for the population weights, and [relations](relations-coverage.md) for dated political links.

## Maps and local histories

| Subject | Period | Scope and interpretation |
|---|---|---|
| [Climate](https://doomanalysis.com/planet/?country=EGY) | 1901–2025 | CRU-CY 4.10 temperature and precipitation for 204 economies. CRU TS 4.10 local series from 1961 at 0.5°. Compare 1961–90, 1991–2020 and 2025. The station support filter applies to the change maps. A pin and the country use separate series. |
| Terrain | 2022 | NOAA ETOPO surface, including depth. Display a 5′ mean of 25 original 1′ cells. |
| [Humidity](https://doomanalysis.com/planet/?country=IND&layer=humidity&air=wet29&airYear=2024&month=7&lat=28.6&lon=77.2) | 1973–2024 | Twelve HadISDH land and extreme indices at 5°. For the wet-bulb threshold series, 332,532 of 336,469 cell-months pass the quality screen. Exclude extreme entries with quality code ≥7 and the provisional 2025 edition. |
| [Drought](https://doomanalysis.com/planet/exposure/?country=ESP&year=2022&weight=land&compare=periods&cut=3) | 1902–2024 | SPEI at 3 and 12 months. A count of months at or below −1.5 may include overlapping dry windows. |
| [Heat](https://doomanalysis.com/planet/exposure/?country=IND&risk=tmrun35&year=2024&cut=30) | 1979–2025 | NOAA CPC at 0.5°. No complete years in 1981, 1983–86 or 1992. Reject a cell-year if a required day is absent, outside the file's −90 to 50 °C range or has reversed extremes. This rule can also exclude real high temperatures. |
| Exposure | Fixed 2020 geography | Hold GHSL population or GAEZ cropland constant under past weather. The country ranking requires 90% coverage of the selected weight. Past damage or population cannot be recovered from this comparison. |
| [Fire](https://doomanalysis.com/planet/exposure/?country=BRA&risk=burn) | 2001–2020 | GFED5, 240 monthly fields at 0.25°. Country allocations use cell centres. The file's mean annual area is 775.47 Mha against 774 Mha in the paper. Keep the difference. |
| [Flood](https://doomanalysis.com/planet/exposure/?country=NLD#flood) | 2020 population | 187 usable economies in the 2022 study. Population in the inundation footprint over 15 cm for a 1% annual probability event, excluding flood defences. |
| [Basins](https://doomanalysis.com/planet/water/?country=EGY) | FAO v2 | 230 basin records, 227 with 700 country–basin pin choices. Boundaries on a 5′ grid indicate location. National inflows come from AQUASTAT. |
| [Seasonal pressure](https://doomanalysis.com/planet/water/?country=EGY&terrain=dryMonths) | 1979–2019 baseline | WRI Aqueduct 4.0. A centre at 5′ resolves 15,828 of 15,833 subbasin profiles. Keep severe scarcity and arid low-use codes distinct. The file contains 4,630 monthly stress ratios above one outside special codes. Retain the source ratios. |
| [Water storage](https://doomanalysis.com/planet/storage/?country=EGY&waterUnit=volume) | Apr 2002–Oct 2026 | 262 CSR GRACE and GRACE-FO windows, 125 basin areas. Total terrestrial water includes surface water, soil, snow, ice and groundwater. Use the actual observation dates. Do not add the two measures below to this series. |
| [Reservoirs](https://doomanalysis.com/planet/storage/?country=EGY&reservoir=4478&level=2006-06#reservoirs) | 1999–2018 | GRS and Global Dam Watch. 7,189 sites retained, 56 withheld after the location check. Interpolation and impoundment flags accompany the estimates. |
| [Aquifers](https://doomanalysis.com/planet/storage/?country=THA&aquifer=Bangkok+Basin#aquifers) | 2000–22 and 1980–2000 | 1,693 systems in 63 economies. 542 have both periods. Increasing depth means falling water level. The archive gives 616 systems above 0.1 m/yr, the paper 617. Both yield 210 above 0.5 m/yr. |
| [Irrigation](https://doomanalysis.com/planet/water/?country=EGY&irrCrop=winter-wheat#irrigation) | 2017–20 | CAPMAS Egypt, 165 crop and season rows over four years. Estimated gross requirements at Aswan, canal inlets and fields. Withhold conflicting or shifted rows from comparisons. Water reused downstream may fall if upstream application falls. Purified water has separate fiscal-year accounts. |
| [Supply by cost](https://doomanalysis.com/planet/water/?country=USA&user=3004&plan=2050&stream=supply&cap=2&allocation=1871#texas) | 2030–80 plan | Texas 2027 plan v1, six decades, 254 counties, 4,304 recipients. Use allocations only once in each period. Multiple linked projects may serve the same allocation. The plan uses 2023 costs and proposes future works. |
| [Harvests](https://doomanalysis.com/planet/land/?country=EGY&crop=WHE&field=difference#plot) | 2019–21 | GAEZ v5 spatial allocations around 2020. Match on the same hectares. Wheat 135 economies, maize 177, rice 137, soy 137 and barley 123. Prices are annual FAOSTAT producer prices, 2015–24. The fixed-price comparison excludes costs. |
| [Suitability](https://doomanalysis.com/planet/land/?country=EGY&crop=WHE&field=screen&inputs=H&supply=I&lat=30.23&lon=31.11) | 2001–20 climate | 22 crop, input and water cases across 220 economies. Pair cells at 30″ before aggregating to 5′. Show protected land, biodiversity areas, wetlands, dense tree cover and current uses. Exclude two low-input maize screens whose source files are byte-identical. Coarser yield comparisons have separate inputs. No claim to water, spare land or rights follows. |
| [Timber](https://doomanalysis.com/planet/forests/?country=DEU&stand=FAWS&timber=ratio&timberYear=2024#timber) | 1990–2025 | Eurostat, 33 countries, 800 country-years and 585 balanced ledgers. Keep all forest and forest available for wood supply separate. Compare harvest with growth only on matching footprints. |
| [Atmosphere and sinks](https://doomanalysis.com/planet/emissions/?country=PER&flux=ocean&lon=-123.5&lat=-1.5#uptake) | 1959–2025 | GCB global budget from 1959. NOAA AGGI and concentrations from 1979. Seven GCB 2016–25 mean grids in t CO₂/km²/yr. Preserve sign, ocean and land masks and the budget imbalance. |

## Checks and boundaries

- In 2024 the matched land accounts contain 1,585.784 million hectares of cropland, 99.88% of the FAOSTAT world row of 1,587.711 million hectares. In 2025 the roundwood rows contain 3,910.695 million m³, 99.83% of the published 3,917.419 million m³. World totals retain contributions outside our country list.
- Of 11,135 dependency ratios, 10,572 have enough data to check the calculation. Add accounted surface water and groundwater inflow before dividing by inflow plus internal renewable resources. Using the net external balance instead would change 718 cases. For stress, 5,539 of 6,432 observations can be checked against freshwater withdrawals divided by renewable water less environmental requirements. Every complete calculation is within 0.005 percentage points of the source. Incomplete checks keep the source value alone. [FAO methodology](https://www.fao.org/aquastat/en/overview/methodology/water-resources/)
- Egypt's additional water calculation uses the [World Bank 2016 plant benchmark](https://documents1.worldbank.org/curated/en/099222103142331203/pdf/P17729208d7ecb0f10abb608eec717ca6e2.pdf#page=28). Incremental lift power can be priced separately. Plant power is already in the benchmark. A real destination price would require the route, pipes, losses, financing, operations and supply contract.
- For CO₂, 22,263 fossil estimates since 1850 match the corresponding GCB workbook cells. Keep the separately reported transfer and the computed consumption gap. They differ by more than 1 Mt in 53 country-years. Exclude three negative Panamanian consumption estimates and the 2023–25 Mexican methane breakdown with a negative sector. Six groups in EDGAR have combined geography. Never allocate one group's total to each member. Omit a gridded fossil release with negative values and an ocean observation grid with contradictory period metadata.
- Attribution varies by file. CRU and the adapted Egypt boundaries carry separate database terms. AQUASTAT lists CC BY-NC-SA 4.0 in the dissemination system. Follow the [file-specific notices](../public/atlas/earth/readme.txt) before reuse. The input ledger lists source addresses. The original terms still apply.

## Reproducing the release

The [input ledger](../scripts/earth/inputs.tsv) pins 741 cached inputs totalling 16,364,282,701 bytes by file, size, SHA-256 and source address. The two identical fine-resolution maize files remain listed for audit. The GHSL population entry describes the extracted 2020 TIFF. The URL points to the distribution ZIP. [Settlement preparation](../scripts/society/settlement.py) pins and extracts that archive.

Use Python 3.13 with the versions specified in [verify.py](../scripts/earth/verify.py). Place the release's cached inputs under the temporary directory in `doom-atlas/earth` and `doom-atlas/society` according to the first column. To use a persistent cache set `ATLAS_CACHE` to its root and `EARTH_DOWNLOADS` to its earth subdirectory. A data provider can change a file in place, so a fresh request may yield a different edition. The offline commands assume the Python packages are already available.

```sh
uv run --offline --python 3.13 --no-project scripts/earth/verify.py --inputs-only
uv run --offline --python 3.13 --no-project scripts/earth/verify.py
```

The second command starts in an empty temporary directory with the importers and the atlas place list. It builds intermediates from scratch, blocks source downloads and checks every requested file and source address. Pass `--keep` with a new directory to retain the results. For an intentional release update, `--save-inputs` writes a new ledger to a separate file after the regenerated outputs match. Review source changes before replacing the old ledger.

The December run reproduced all 2,020 data files from 25 importers byte for byte, including compression. The reader warned about the numeric type of the CSR latitude and longitude valid-range attributes. Both complete coordinate vectors matched the required 0.25° sequences exactly. The comparison allows changes to compression alone and reports the byte-identical count separately. Static area and year files and the dictionary below are built from these verified archives during the site build.

## National data dictionary

The five books contain 1,292,451 observations in 167 series. Counts include estimates, imputed values and arithmetic such as forest area change. Within a series, “areas” counts places with at least one observation. The first and last years do not imply continuous reporting. The [downloadable dictionary](https://doomanalysis.com/atlas/earth/coverage.json) supplies source links, flag definitions, original area names and counts for every reported year.

For example, the 2023 Egyptian dependence ratio is stored at `["4192"]["2023"]` in the [Egypt file](https://doomanalysis.com/atlas/earth/water/EGY.json) and `["EGY"]["4192"]` in the [2023 file](https://doomanalysis.com/atlas/earth/water/2023.json). Both give the value and the imputation flag. The following tables use file units before display scaling.

### Freshwater · FAO AQUASTAT

| Code | Measure | Unit | First | Last | Areas | Observations |
|---|---|---|---:|---:|---:|---:|
| `4150` | Long-term average annual precipitation in volume | 10^9 m3/year | 1961 | 2023 | 184 | 10,712 |
| `4151` | Long-term average annual precipitation in depth | mm/year | 1961 | 2023 | 182 | 10,632 |
| `4154` | Groundwater produced internally | 10^9 m3/year | 1961 | 2023 | 170 | 9,912 |
| `4155` | Surface water produced internally | 10^9 m3/year | 1961 | 2023 | 170 | 9,884 |
| `4156` | Overlap between surface water and groundwater | 10^9 m3/year | 1961 | 2023 | 169 | 9,850 |
| `4157` | Total internal renewable water resources (IRWR) | 10^9 m3/year | 1961 | 2023 | 183 | 10,652 |
| `4158` | Total internal renewable water resources per capita | m3/inhab/year | 1961 | 2023 | 183 | 10,652 |
| `4159` | Surface water: entering the country (total) | 10^9 m3/year | 1961 | 2023 | 190 | 11,140 |
| `4161` | Surface water: inflow submitted to treaties | 10^9 m3/year | 1961 | 2023 | 188 | 10,921 |
| `4162` | Surface water: inflow secured through treaties | 10^9 m3/year | 1961 | 2023 | 190 | 11,140 |
| `4164` | Surface water: accounted inflow | 10^9 m3/year | 1961 | 2023 | 190 | 11,140 |
| `4168` | Surface water: accounted flow of border rivers | 10^9 m3/year | 1961 | 2023 | 190 | 11,140 |
| `4171` | Surface water: leaving the country to other countries (total) | 10^9 m3/year | 1961 | 2023 | 184 | 10,792 |
| `4176` | Surface water: total external renewable | 10^9 m3/year | 1961 | 2023 | 192 | 11,264 |
| `4177` | Groundwater: entering the country (total) | 10^9 m3/year | 1961 | 2023 | 190 | 11,139 |
| `4182` | Water resources: total external renewable | 10^9 m3/year | 1961 | 2023 | 192 | 11,264 |
| `4185` | Total renewable surface water | 10^9 m3/year | 1961 | 2023 | 192 | 11,264 |
| `4187` | Total renewable groundwater | 10^9 m3/year | 1961 | 2023 | 190 | 11,140 |
| `4188` | Total renewable water resources | 10^9 m3/year | 1961 | 2023 | 194 | 11,344 |
| `4190` | Total renewable water resources per capita | m3/inhab/year | 1961 | 2023 | 194 | 11,344 |
| `4192` | Dependency ratio | % | 1961 | 2023 | 190 | 11,135 |
| `4196` | Total exploitable water resources | 10^9 m3/year | 1961 | 2023 | 64 | 3,675 |
| `4197` | Total dam capacity | km3 | 1961 | 2023 | 164 | 8,945 |
| `4250` | Agricultural water withdrawal | 10^9 m3/year | 1965 | 2023 | 180 | 6,089 |
| `4251` | Municipal water withdrawal | 10^9 m3/year | 1965 | 2023 | 183 | 6,389 |
| `4252` | Industrial water withdrawal | 10^9 m3/year | 1965 | 2023 | 180 | 6,170 |
| `4253` | Total water withdrawal | 10^9 m3/year | 1962 | 2023 | 180 | 6,439 |
| `4257` | Total water withdrawal per capita | m3/inhab/year | 1962 | 2023 | 180 | 6,452 |
| `4260` | Irrigation water requirement | 10^9 m3/year | 1987 | 2023 | 160 | 3,229 |
| `4261` | Fresh surface water withdrawal | 10^9 m3/year | 1965 | 2023 | 137 | 3,490 |
| `4262` | Fresh groundwater withdrawal | 10^9 m3/year | 1965 | 2023 | 137 | 3,569 |
| `4263` | Total freshwater withdrawal | 10^9 m3/year | 1962 | 2023 | 183 | 6,531 |
| `4264` | Desalinated water produced | 10^9 m3/year | 1980 | 2023 | 100 | 2,756 |
| `4270` | Treated municipal wastewater | 10^9 m3/year | 1963 | 2023 | 125 | 2,923 |
| `4313` | Area equipped for irrigation: total | 1000 ha | 1961 | 2023 | 180 | 5,916 |
| `4451` | Direct use of agricultural drainage water | 10^9 m3/year | 1993 | 2023 | 37 | 488 |
| `4452` | Groundwater: accounted inflow | 10^9 m3/year | 1961 | 2023 | 190 | 11,140 |
| `4535` | Direct use of treated municipal wastewater | 10^9 m3/year | 1963 | 2023 | 72 | 1,500 |
| `4549` | Environmental Flow Requirements | 10^9 m3/year | 1962 | 2023 | 154 | 8,663 |
| `4550` | SDG 6.4.2. Water Stress | % | 1962 | 2023 | 179 | 6,432 |
| `4569` | SDG 6.4.2. Municipal Sector Contribution to Water Stress | % | 1965 | 2023 | 177 | 5,912 |

### Land · FAOSTAT

| Code | Measure | Unit | First | Last | Areas | Observations |
|---|---|---|---:|---:|---:|---:|
| `6600` | Country area | 1000 ha | 1961 | 2024 | 220 | 12,801 |
| `6601` | Land area | 1000 ha | 1961 | 2024 | 220 | 12,802 |
| `6610` | Agricultural land | 1000 ha | 1961 | 2024 | 212 | 12,459 |
| `6616` | Land area actually irrigated | 1000 ha | 2006 | 2024 | 42 | 299 |
| `6620` | Cropland | 1000 ha | 1961 | 2024 | 210 | 12,331 |
| `6621` | Arable land | 1000 ha | 1961 | 2024 | 208 | 12,203 |
| `6630` | Temporary crops | 1000 ha | 2001 | 2024 | 208 | 4,958 |
| `6633` | Temporary meadows and pastures | 1000 ha | 2001 | 2024 | 207 | 4,927 |
| `6640` | Temporary fallow | 1000 ha | 2001 | 2024 | 208 | 4,958 |
| `6646` | Forest land | 1000 ha | 1990 | 2024 | 212 | 7,205 |
| `6650` | Permanent crops | 1000 ha | 1961 | 2024 | 201 | 11,598 |
| `6655` | Permanent meadows and pastures | 1000 ha | 1961 | 2024 | 200 | 11,659 |
| `6656` | Perm. meadows & pastures - Cultivated | 1000 ha | 2001 | 2024 | 61 | 1,067 |
| `6659` | Perm. meadows & pastures - Nat. growing | 1000 ha | 1997 | 2024 | 64 | 1,198 |
| `6666` | Cropland area under zero or no tillage | 1000 ha | 2013 | 2024 | 33 | 135 |
| `6668` | Cropland area under organic agric. | 1000 ha | 2004 | 2024 | 161 | 1,134 |
| `6670` | Other land | 1000 ha | 1990 | 2024 | 217 | 7,379 |
| `6680` | Inland waters | 1000 ha | 1961 | 2024 | 161 | 9,150 |
| `6690` | Land area equipped for irrigation | 1000 ha | 1961 | 2024 | 184 | 10,170 |
| `6694` | Cropland area actually irrigated | 1000 ha | 2001 | 2024 | 68 | 731 |
| `6762` | Land used for aquaculture | 1000 ha | 2007 | 2024 | 46 | 280 |

### Forest assessments · FAO FRA 2025

| Code | Measure | Unit | First | Last | Areas | Observations |
|---|---|---|---:|---:|---:|---:|
| `1a_forestArea` | Forest | 1000 ha | 1990 | 2025 | 217 | 1,302 |
| `1a_landArea` | Land | 1000 ha | 1990 | 2025 | 217 | 1,302 |
| `1a_otherWoodedLand` | Other wooded land | 1000 ha | 1990 | 2025 | 217 | 1,302 |
| `1b_naturallyRegeneratingForest` | Naturally regenerating forest | 1000 ha | 1990 | 2025 | 212 | 1,260 |
| `1b_plantationForest` | Plantation forest | 1000 ha | 1990 | 2025 | 208 | 1,236 |
| `1b_plantedForest` | Planted forest | 1000 ha | 1990 | 2025 | 212 | 1,260 |
| `1b_primary` | Primary forest | 1000 ha | 1990 | 2025 | 154 | 899 |
| `1c_mangroves` | Mangroves | 1000 ha | 1990 | 2025 | 209 | 1,241 |
| `1d_afforestation` | Afforestation | 1000 ha/year | 2000 | 2025 | 122 | 569 |
| `1d_deforestation` | Deforestation | 1000 ha/year | 2000 | 2025 | 134 | 620 |
| `1d_expansion` | Forest expansion | 1000 ha/year | 2000 | 2025 | 123 | 586 |
| `1d_nat_exp` | Natural expansion | 1000 ha/year | 2000 | 2025 | 100 | 467 |
| `2a_gs_ha_forest` | Growing stock per hectare | m³/ha over bark | 1990 | 2025 | 198 | 1,185 |
| `2a_gs_tot_forest` | Growing stock in forest | million m³ over bark | 1990 | 2025 | 203 | 1,215 |
| `2a_gs_tot_planted` | Growing stock in planted forest | million m³ over bark | 1990 | 2025 | 173 | 1,005 |
| `2d_carbon_agb_total` | Carbon in above-ground biomass | Mt C | 1990 | 2025 | 203 | 1,204 |
| `2d_carbon_bgb_total` | Carbon in below-ground biomass | Mt C | 1990 | 2025 | 203 | 1,204 |
| `3a_prim_prod` | Production as primary management objective | 1000 ha | 1990 | 2025 | 185 | 1,075 |
| `3b_forMngt` | Forest with management plan | 1000 ha | 1990 | 2025 | 138 | 743 |
| `3b_protected` | Forest in protected areas | 1000 ha | 1990 | 2025 | 201 | 1,120 |
| `4a_priv_own` | Privately owned forest | 1000 ha | 1990 | 2020 | 193 | 938 |
| `4a_pub_own` | Publicly owned forest | 1000 ha | 1990 | 2020 | 194 | 946 |
| `5a_diseases` | Disease damage | 1000 ha | 2000 | 2023 | 58 | 966 |
| `5a_insect` | Insect damage | 1000 ha | 2000 | 2023 | 72 | 1,240 |
| `5a_weather` | Severe weather damage | 1000 ha | 2000 | 2023 | 65 | 1,005 |
| `5b_fire_forest` | Burned forest | 1000 ha | 2000 | 2023 | 180 | 3,598 |
| `net` | Net forest area change | 1000 ha/year | 2000 | 2025 | 217 | 1,085 |

### Wood products · FAOSTAT

| Code | Measure | Unit | First | Last | Areas | Observations |
|---|---|---|---:|---:|---:|---:|
| `fuel` | Wood fuel · Removals quantity | m3 | 1961 | 2025 | 194 | 11,249 |
| `industrial` | Industrial roundwood · Removals quantity | m3 | 1961 | 2025 | 171 | 9,586 |
| `panels` | Wood-based panels · Production | m3 | 1961 | 2025 | 212 | 8,041 |
| `paper` | Paper and paperboard · Production | t | 1961 | 2025 | 137 | 6,568 |
| `pellets` | Wood pellets · Production | t | 2012 | 2025 | 80 | 1,030 |
| `pulp` | Wood pulp · Production | t | 1961 | 2025 | 97 | 4,466 |
| `round` | Roundwood · Removals quantity | m3 | 1961 | 2025 | 194 | 11,282 |
| `roundIn` | Roundwood · Import quantity | m3 | 1961 | 2025 | 212 | 9,205 |
| `roundOut` | Roundwood · Export quantity | m3 | 1961 | 2025 | 211 | 8,699 |
| `sawn` | Sawnwood · Production | m3 | 1961 | 2025 | 212 | 9,680 |
| `woodIn` | Wood, pulp and paper products (export/import) · Import value | 1000 USD | 2000 | 2025 | 212 | 5,452 |
| `woodOut` | Wood, pulp and paper products (export/import) · Export value | 1000 USD | 2000 | 2025 | 212 | 5,452 |

### Emissions · GCB and EDGAR

| Code | Measure | Unit | First | Last | Areas | Observations |
|---|---|---|---:|---:|---:|---:|
| `BLUE` | Land-use change · BLUE | Mt CO₂ | 1850 | 2025 | 195 | 34,320 |
| `LUCE` | Land-use change · LUCE | Mt CO₂ | 1850 | 2025 | 195 | 34,320 |
| `OSCAR` | Land-use change · OSCAR | Mt CO₂ | 1850 | 2025 | 195 | 34,320 |
| `cement` | Cement process | Mt CO₂ | 1750 | 2025 | 205 | 18,817 |
| `ch4` | Methane | kt CH₄ | 1970 | 2025 | 207 | 11,592 |
| `ch4.1.A.1.a` | Main Activity Electricity and Heat Production | kt CH₄ | 1970 | 2025 | 198 | 10,941 |
| `ch4.1.A.1.bc` | Petroleum Refining - Manufacture of Solid Fuels and Other Energy Industries | kt CH₄ | 1970 | 2025 | 155 | 6,578 |
| `ch4.1.A.2` | Manufacturing Industries and Construction | kt CH₄ | 1970 | 2025 | 197 | 10,879 |
| `ch4.1.A.3.a` | Civil Aviation | kt CH₄ | 1970 | 2025 | 183 | 7,610 |
| `ch4.1.A.3.b` | Road Transportation | kt CH₄ | 1970 | 2025 | 198 | 11,048 |
| `ch4.1.A.3.c` | Railways | kt CH₄ | 1970 | 2025 | 132 | 4,924 |
| `ch4.1.A.3.d` | Water-borne Navigation | kt CH₄ | 1970 | 2025 | 153 | 6,454 |
| `ch4.1.A.3.e` | Other Transportation | kt CH₄ | 1970 | 2025 | 136 | 3,996 |
| `ch4.1.A.4` | Residential and other sectors | kt CH₄ | 1970 | 2025 | 201 | 11,118 |
| `ch4.1.A.5` | Non-Specified | kt CH₄ | 1970 | 2025 | 175 | 7,208 |
| `ch4.1.B.1` | Solid Fuels | kt CH₄ | 1970 | 2025 | 171 | 8,911 |
| `ch4.1.B.2` | Oil and Natural Gas | kt CH₄ | 1970 | 2025 | 190 | 8,983 |
| `ch4.2.B` | Chemical Industry | kt CH₄ | 1970 | 2025 | 75 | 3,903 |
| `ch4.2.C` | Metal Industry | kt CH₄ | 1970 | 2025 | 81 | 3,491 |
| `ch4.3.A.1` | Enteric Fermentation | kt CH₄ | 1970 | 2025 | 199 | 11,121 |
| `ch4.3.A.2` | Manure Management | kt CH₄ | 1970 | 2025 | 200 | 11,177 |
| `ch4.3.C.1` | Emissions from biomass burning | kt CH₄ | 1970 | 2025 | 194 | 10,788 |
| `ch4.3.C.7` | Rice cultivations | kt CH₄ | 1970 | 2025 | 121 | 6,472 |
| `ch4.4.A` | Solid Waste Disposal | kt CH₄ | 1970 | 2025 | 199 | 11,141 |
| `ch4.4.B` | Biological Treatment of Solid Waste | kt CH₄ | 1970 | 2025 | 99 | 5,459 |
| `ch4.4.C` | Incineration and Open Burning of Waste | kt CH₄ | 1970 | 2025 | 124 | 6,714 |
| `ch4.4.D` | Wastewater Treatment and Discharge | kt CH₄ | 1970 | 2025 | 207 | 11,589 |
| `ch4.4.E` | Other | kt CH₄ | 1970 | 2025 | 198 | 11,079 |
| `ch4.5.B` | Fossil fuel fires | kt CH₄ | 1970 | 2025 | 5 | 225 |
| `coal` | Coal | Mt CO₂ | 1750 | 2025 | 177 | 18,143 |
| `consumption` | Consumption-based CO₂ | Mt CO₂ | 1990 | 2024 | 120 | 4,184 |
| `flaring` | Flaring | Mt CO₂ | 1750 | 2025 | 208 | 12,406 |
| `gap` | Consumption less territorial emissions | Mt CO₂ | 1990 | 2024 | 120 | 4,183 |
| `gas` | Gas | Mt CO₂ | 1750 | 2025 | 150 | 14,537 |
| `landUse` | Net land-use change CO₂ | Mt CO₂ | 1850 | 2025 | 195 | 34,320 |
| `n2o` | Nitrous oxide | kt N₂O | 1970 | 2025 | 207 | 11,592 |
| `n2o.1.A.1.a` | Main Activity Electricity and Heat Production | kt N₂O | 1970 | 2025 | 198 | 10,944 |
| `n2o.1.A.1.bc` | Petroleum Refining - Manufacture of Solid Fuels and Other Energy Industries | kt N₂O | 1970 | 2025 | 155 | 6,581 |
| `n2o.1.A.2` | Manufacturing Industries and Construction | kt N₂O | 1970 | 2025 | 197 | 10,882 |
| `n2o.1.A.3.a` | Civil Aviation | kt N₂O | 1970 | 2025 | 183 | 7,613 |
| `n2o.1.A.3.b` | Road Transportation | kt N₂O | 1970 | 2025 | 198 | 11,051 |
| `n2o.1.A.3.c` | Railways | kt N₂O | 1970 | 2025 | 132 | 4,927 |
| `n2o.1.A.3.d` | Water-borne Navigation | kt N₂O | 1970 | 2025 | 153 | 6,457 |
| `n2o.1.A.3.e` | Other Transportation | kt N₂O | 1970 | 2025 | 136 | 3,996 |
| `n2o.1.A.4` | Residential and other sectors | kt N₂O | 1970 | 2025 | 201 | 11,121 |
| `n2o.1.A.5` | Non-Specified | kt N₂O | 1970 | 2025 | 175 | 7,208 |
| `n2o.1.B.1` | Solid Fuels | kt N₂O | 1970 | 2025 | 141 | 6,696 |
| `n2o.1.B.2` | Oil and Natural Gas | kt N₂O | 1970 | 2025 | 121 | 5,587 |
| `n2o.2.B` | Chemical Industry | kt N₂O | 1970 | 2025 | 64 | 3,363 |
| `n2o.2.G` | Other Product Manufacture and Use | kt N₂O | 1970 | 2025 | 207 | 11,592 |
| `n2o.3.A.2` | Manure Management | kt N₂O | 1970 | 2025 | 200 | 11,149 |
| `n2o.3.C.1` | Emissions from biomass burning | kt N₂O | 1970 | 2025 | 194 | 10,791 |
| `n2o.3.C.4` | Direct N2O Emissions from managed soils | kt N₂O | 1970 | 2025 | 201 | 11,236 |
| `n2o.3.C.5` | Indirect N2O Emissions from managed soils | kt N₂O | 1970 | 2025 | 201 | 11,236 |
| `n2o.3.C.6` | Indirect N2O Emissions from manure management | kt N₂O | 1970 | 2025 | 200 | 11,180 |
| `n2o.4.B` | Biological Treatment of Solid Waste | kt N₂O | 1970 | 2025 | 99 | 5,419 |
| `n2o.4.C` | Incineration and Open Burning of Waste | kt N₂O | 1970 | 2025 | 124 | 6,717 |
| `n2o.4.D` | Wastewater Treatment and Discharge | kt N₂O | 1970 | 2025 | 207 | 11,592 |
| `n2o.5.A` | Indirect N2O emissions from the atmospheric deposition of nitrogen in NOx and NH3 | kt N₂O | 1970 | 2025 | 202 | 11,291 |
| `n2o.5.B` | Fossil fuel fires | kt N₂O | 1970 | 2025 | 5 | 225 |
| `oil` | Oil | Mt CO₂ | 1750 | 2025 | 208 | 21,536 |
| `other` | Other industrial processes | Mt CO₂ | 1904 | 2025 | 46 | 1,846 |
| `people` | Population | million people | 1950 | 2025 | 208 | 15,049 |
| `since1990` | Cumulative fossil CO₂ since 1990 | Mt CO₂ | 1990 | 2025 | 201 | 7,236 |
| `territorial` | Fossil fuel and industry CO₂ | Mt CO₂ | 1750 | 2025 | 208 | 23,308 |
| `transfers` | Reported emissions transfers · positive for exports | Mt CO₂ | 1990 | 2024 | 120 | 4,183 |
