Doom Analysis · Planet data

National data dictionary
https://doomanalysis.com/atlas/earth/coverage.json
Water, land, forest, wood and emissions. Look up each variable's unit, source and number of reporting areas by year. The area and year files give the same observations in two orders. For Egypt's 2023 water dependency ratio (percent) read ["4192"]["2023"] from https://doomanalysis.com/atlas/earth/water/EGY.json or ["EGY"]["4192"] from https://doomanalysis.com/atlas/earth/water/2023.json. Each result is [value, flag]. Use the flag key in books.water.flags. A missing entry means unavailable, while a recorded zero is included. In the emissions book, check flags for combined territories.

CRU TS 4.10 · 1961–2025 monthly grids
CRU-CY 4.10 · 1901–2025 area-weighted national series
Climatic Research Unit, University of East Anglia
Harris I, Osborn TJ, Jones P, Lister D (2020), Scientific Data 7, 109
https://doi.org/10.1038/s41597-020-0453-3
https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.10/

The modified CRU databases in weather/, points/ and countries.json are available under the Open Database License 1.0.
https://opendatacommons.org/licenses/odbl/1-0/
Individual database contents are licensed under the Database Contents License 1.0.
https://opendatacommons.org/licenses/dbcl/1-0/

National data
https://doomanalysis.com/atlas/earth/countries.json
Each key is an atlas country identifier. The file field preserves the geographic label in the CRU-CY file name. The tmp and pre arrays give the published annual column from 1901 to 2025, in °C and mm per year respectively. Use the original area definitions when comparing countries. Sources are linked from each country row.

Grids
All .bin files here are gzip-compressed, row-major unsigned 16-bit integers in little-endian byte order, unless stated otherwise. The first cell is at the northwest corner, 180°W, 90°N. Values within a row run eastward. Rows run from north to south. A stored value of 65535 is missing. Remove offsets before dividing by the scale.

https://doomanalysis.com/atlas/earth/weather/pre-91.bin
Replace pre with tmp, tmx, wet, frs, pet, vap or balance.
Replace 91 (1991–2020) with 61 (1961–1990) or 25 (2025).
Each global CRU TS layer has 360 rows of 720 half-degree cells.

pre       annual precipitation in mm, nearest millimetre
tmp       daily mean temperature in °C, subtract 10000 and divide by 100
tmx       warmest month's mean daily high in °C, subtract 10000 and divide by 100
wet       number of wet days, divide by 10
frs       number of frost days, divide by 10
pet       annual potential evapotranspiration in mm, nearest millimetre
vap       annual mean water vapour pressure in hPa, divide by 100
balance   annual pre minus pet in mm, subtract 20000

Each field uses the arithmetic mean of annual values over the named period. Means of daily variables weight each month by actual days. Monthly pet rates in mm/day are multiplied by days in month. The balance uses unrounded inputs. The warmest-month statistic finds the maximum monthly mean of daily highs in each year, then averages those values.

For pre and tmp only, replace 91 with n61, n91 or n25 for the count of months with at least one contributing station. Replace 91 with d91 or d25 for the difference between successive displayed fields, using the offset 32768 and the original scale. These comparisons require at least 80% of months with contributing stations in each period.

Local histories
https://doomanalysis.com/atlas/earth/points/0-0.bin
Replace 0-0 with tile row (0–5) and tile column (0–11). Tiles are 30° square. Each tile has 512 consecutive layers of 60 × 60 half-degree cells.

Layers 0–251 are monthly values, outermost index period (61, 91, 25), then variable (tmp, pre, tmx, pet, vap, wet, frs), then month (January–December). Subtract 1000 from temperature values only, then divide all values by 10. Totals refer to one month. tmx is the mean daily high that month.
Layers 252–316 give annual mean temperature 1961–2025. Subtract 10000 and divide by 10.
Layers 317–381 give annual precipitation 1961–2025 in mm.
Layers 382–446 and 447–511 provide the monthly coverage counts per year for temperature and precipitation, respectively. Annual pin plots use only years with at least 10 contributing months.

Elevation and sea floor
https://doomanalysis.com/atlas/earth/elevation.bin
NOAA NCEI ETOPO 2022 60 arc-second surface model. 2160 × 4320 five-minute grid, arithmetic mean over each 5 × 5 block. Subtract 12000 to obtain metres. Near shore a cell may include ocean and land. The separate light.bin texture is an illustration of slope, 1080 × 2160 signed bytes, with vertical exaggeration. It has no role in the numerical readout.
https://www.ncei.noaa.gov/products/etopo-global-relief-model

Natural Earth 1:50m physical and cultural boundaries
https://www.naturalearthdata.com/

Land and crops
FAO and IIASA. 2025. Global Agro-Ecological Zones version 5. Accessed 21 December 2026.
https://github.com/un-fao/gaezv5/wiki
https://data.fao.org/catalog/dataset/b20a9cad-449d-49de-9605-e8ada5543961
https://data.apps.fao.org/gismgr/api/v2/catalog/workspaces/GAEZ-V5/mapsets/RES05-WDC
https://data.fao.org/catalog/dataset/190bdbf3-dd66-4515-a466-471661808612
Licence CC BY 4.0. https://creativecommons.org/licenses/by/4.0/
The map pages link the original rasters individually. The land/ files below are adaptations of the grids.

All grids in land/ are 4320 × 2160, in the same orientation as the climate grids. LC01, LC02 and LC04 are land cover percentages (built-up, cropland, tree cover), averaged from 30 arc-seconds by surface area, then multiplied by 10. The maps mask the sea with Natural Earth boundaries. Areas in scenarios.json use grid-cell area and the original fractions before rounding. Stocks of forest land in the national accounts use land use definitions and can differ from tree cover.

Crop keys are WHE wheat, MZE maize, RCW rice, SOY soybeans and BRL barley. The attainable yields use wetland rice (RCW) with a separate dryland case (RCD). The 2020 production data cover paddy rice as a single crop.
In the seven-letter variable names the crop code comes first followed by management and water codes. HRLM is high-input and rain-fed, HILM high-input and irrigated, LRLM low-input and rain-fed, LILM low-input and irrigated. E.g. WHEHILM.bin contains RES05-YCX attainable kg of dry wheat per hectare on existing cropland using 2001–2020 AgERA5 climate. A zero is a modelled zero. Files prefixed with water use RES05-WDC for net requirement during one crop cycle on current cropland, in mm. Each mm over one hectare is 10 m³.
scenarios.json contains [cropped ha, matched ha, HRLM, HILM, LRLM, LILM] by crop and place. Yields are cropped-area-weighted kg dry per hectare on matched cells, including zero-yield cells. Places with zero matched hectares after rounding are omitted. The same hectares are tested repeatedly. Do not sum potential across crops.

Grids in land/ with prefixes area, production, actual and gap have different units. E.g. productionWHE.bin holds allocated 2020 wheat harvests from 2019–2021 statistics. After masking 65535, convert the other codes with exp(code / 5000) − 1. Units are harvested hectares (RES06-HAR), harvest tonnes (RES06-PRD), tonnes per harvested hectare (RES06-YLD) and tonnes of apparent production gap (RES07-QGA). Original zeros are flagged missing by the upstream rasters, including in the gap layer. The production grids use WST, both water regimes combined.
harvested.json uses the original uncompressed values before quantization. Each cell belongs to the place at its centre on the 1:50m Natural Earth grid. The world total includes cells with no assigned country. Each point gives longitude and latitude of a cell with maximum area of the chosen crop in that country. The regional harvest, irrigated and rain values count harvested hectares. Production and gap are tonnes. Matched area (ha) and base output (t) count only cells where a numeric production gap is available.

FAO. 2026. FAOSTAT. Land use, prices received by agricultural producers, forestry production and trade. Accessed 21 December 2026. Licence CC BY 4.0.
https://www.fao.org/faostat/en/#data/RL
https://www.fao.org/faostat/en/#data/PP
https://www.fao.org/faostat/en/#data/FO
https://www.fao.org/contact-us/terms/db-terms-of-use/en
land/prices.json contains current USD per tonne by crop, country and year, followed by the FAOSTAT observation flag. The site multiplies dry yield differences divided by the dry share of harvest weight by that producer price. This is a fixed-price comparison before costs.
FAO. 2026. Global Forest Resources Assessment 2025. Accessed 21 December 2026. Licence CC BY 4.0.
https://fra-data.fao.org/assessments/fra/2025/WO/home/

Basins and national tables
FAO. Major Hydrological Basins, version 2. Accessed 21 December 2026.
https://storage.googleapis.com/fao-maps-catalog-data/projects/SDG6-Basin-Maps/FAO_MBM_v2.zip
basins.bin uses the five-minute grid with the FAO major basin ID. Zero is outside mapped basins. basins.json links the ID to name, land area by territory and pin choices. Country attribution is approximate and gives no measure of water flows.
FAO. AQUASTAT. National series, 1961–2023. Accessed 21 December 2026.
https://www.fao.org/aquastat/en/
https://data.fao.org/catalog/dataset/945666e6-7803-4621-b8ef-cfd885a84596
The AQUASTAT dissemination system lists CC BY-NC-SA 4.0. https://creativecommons.org/licenses/by-nc-sa/4.0/
The water, forest, land and wood folders contain national series and yearly maps. Replace BRA in /atlas/earth/forest/BRA.json with a three-letter country code to obtain that country's series, or an available year for a cross section. Each observation contains the original value and a source flag. Source units are preserved internally. Code D in forest records is the difference of two forest areas divided by the years elapsed.

Weather exposure
https://doomanalysis.com/planet/exposure/
The base URL for all files here is https://doomanalysis.com/atlas/earth/exposure/
The map, the pin and the country use separate geographic units. No layer estimates deaths, displacement or economic damage.

Drought
Global SPEI database, CSIC, SPEIbase 2.11.0. CRU TS 4.09 water balance. Units are standardized, local by calendar month.
https://spei.csic.es/database.html
https://spei.csic.es/spei_database_2_11/nc/spei03.nc
https://spei.csic.es/spei_database_2_11/nc/spei12.nc
The adapted databases in spei03/ and spei12/ are available under the Open Database License 1.0.
https://opendatacommons.org/licenses/odbl/1-0/
Their individual contents use the Database Contents License 1.0.
https://opendatacommons.org/licenses/dbcl/1-0/
Each full year, 1902–2024, counts months where the rolling 3- or 12-month index is ≤ −1.5. Windows overlap. The monthly flags may be separated in time. Year 1901 has incomplete windows and is excluded. No adjustment for irrigation, groundwater, station density or changing vulnerability is made.

Heat
CPC Global Unified Temperature data provided by NOAA PSL, Boulder, Colorado, USA.
https://psl.noaa.gov/data/gridded/data.cpc.globaltemp.html
https://downloads.psl.noaa.gov/Datasets/cpc_global_temp/
CPC 1979–2025. Each day is a 06–06 UTC interval on the source calendar. The grids interpolate air temperatures. A minimum can occur during daylight.
tmax35/ and tmax40/ count days reaching at least 35 °C or 40 °C respectively. tmin25/ counts days with a daily minimum of at least 25 °C. tm35low25/ requires the high of 35 °C and the low of 25 °C on the same day, both inclusive. tmrun35/ records the longest unbroken run of daily highs ≥ 35 °C, truncated at each calendar year boundary. Ties use the first run. The population and cropland thresholds on this layer refer to a consecutive number of days.
The atlas excludes a complete cell-year of any required series with a missing or nonfinite observation or a value outside the file's declared valid_range of −90 to 50 °C. There are 21,744 such out-of-range daily highs and 215 lows after screening out missing values. Both series are excluded where a daily low exceeds the high (7 cell-days in total). No clipping or replacement. The 50 °C ceiling can exclude genuine extremes, making the omissions geographically selective. This screen cannot catch all errors. In 1981, 1983–86 and 1992 a day or more is missing in all cells. Land coverage also changes, particularly in 2006. Use the matched area or population shown for each year.
heat/detail0.bin to detail71.bin follow the standard 30° pin layout below, with 18 unsigned 16-bit bands of 60 × 60 cells per year. Band 0 uses bits with weights 1 (missing high), 2 (missing low), 4 (high outside range), 8 (low outside range), 16 (low above high). The export retains flags for the requested layer, masks 21, 21, 26, 31 and 21 in the order above. Band 1 holds the end day of the first longest run, 1-based, 0 for no run. For each of the four count series, four consecutive bands from 2 through 17 contain three monthly counts each. The January–March band encodes January + 32 × February + 1024 × March. The same rule holds for each following quarter. No monthly totals or dates are shown for excluded years.

Fixed geography for heat and drought
Each weather folder contains counts.json. Bases give 2020 people, then circa-2020 cropland in hectares. Series contain years starting at start. Each year gives people first, then hectares. The first element of each array is the area or population with a complete record that year. The remaining elements give amounts at or above the thresholds, in their listed order. Quantities are summed before rounding. Percentages divide by the matched portion. Countries with less than 90% matched are omitted from comparisons and trend charts. World totals include cells outside the atlas outlines. These are exposure estimates under identical settlement and land cover, including for historical weather.
Population centres at 30″ come from Schiavina, Freire, Carioli & MacManus (2023), GHS-POP R2023A, © European Union. CC BY 4.0.
https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE
Cropland comes from FAO & IIASA GAEZ v5, LC02 aggregated to 5′, CC BY 4.0, as above.
Use Natural Earth 1:10m contemporary country masks on the two original footprint grids, then sum into 0.5° cells.

Burned area
Chen et al. (2023), GFED5 Burned Area, CC BY 4.0.
https://doi.org/10.5281/zenodo.7668424
https://doi.org/10.5194/essd-15-5227-2023
Use 240 monthly fields for 2001–2020 from BA.zip. burn/ uses Total, cropFire/ uses Crop and forestFire/ sums Norm land cover 1, 2, 3 and 17. Country sums in burn.json assign 0.25° cell centres to 1:10m Natural Earth outlines. Series rows hold total, crop, forest, deforestation, peat and other km². Other is the residual. Bases give burnable area in km². Some cell centres have no country. Repeated fire can make a sum over months exceed the area of a cell. Layers show km² burned in each cell, whose physical size changes with latitude. The 20-year global mean from the archive is 775.47 million ha/yr, 1.47 million ha/yr above the paper's 774. The cause is unresolved. The maps preserve the archived values.

Grids and time series
Weather grids are 720 × 360, 0.5°. Fire grids are 1440 × 720, 0.25°. Within any folder use y0.bin for the first year and increment the number for each subsequent year. Example for Spain’s 2022 drought, spei03/y120.bin.
Each pin0.bin to pin71.bin holds a 30° square over all years. Squares run west to east in 12 columns, then north to south in 6 rows. Each starts with the first year, followed by all subsequent years. A year holds 60 × 60 weather cells or 120 × 120 fire cells. Weather counts are whole days or months. For fire, square the encoded number divided by 1000 to obtain km². All values use the general Grids specification, including the missing value of 65535.
Drought only, months0.bin to months71.bin hold 12 flags per cell-year in the same layout as the pin files. January is the least significant bit.
For each weather cutoff n, frequency{n}.bin gives the earlier count of years meeting that cutoff in the high byte, the later count in the low byte. Only cells with a full record in both intervals qualify. Drought compares 1961–1990 with 1991–2020. Heat compares 1994–2009 with 2010–2025. The map shows later minus earlier.

Flood exposure
Rentschler, Salhab & Jafino (2022). CC BY 4.0. Supplementary table 1.
https://doi.org/10.1038/s41467-022-30727-4
flood.json uses the PDF page, country ordinal in the table, original label, population in thousands, exposed population in thousands and published percentage, in that order. The study's model combines river, rain and coastal water depths above 15 cm with 2020 WorldPop. Existing flood protection is excluded. Counts refer to a 1-in-100-year hazard. The table rounds the three quantities independently and includes a zero denominator for Monaco.

Land suitability · land/screen/
FAO and IIASA. 2025. Global Agro-Ecological Zones v5. Accessed 22 December 2026. CC BY 4.0. Computed and aggregated by Doom Analysis. Natural Earth 1:10m boundaries. No endorsement implied.
https://data.apps.fao.org/catalog/dataset/f5fee0e3-1275-421a-9a40-3b19428d07fc
https://data.apps.fao.org/gismgr/api/v2/catalog/workspaces/GAEZ-V5/mapsets/RES05-SIX30AS
https://data.apps.fao.org/catalog/dataset/2305ca63-e1b1-4a0b-a6cf-a77bc89c3e83
https://data.fao.org/catalog/dataset/190bdbf3-dd66-4515-a466-471661808612
https://github.com/un-fao/gaezv5/wiki
https://www.naturalearthdata.com/
https://creativecommons.org/licenses/by/4.0/

Source naming
Start with WHE (wheat), MZE (maize), RCW (wetland rice), RCD (dryland rice), SOY (soybeans) or BRL (barley). Append HRLM, HILM, LRLM or LILM for high inputs with rain, high inputs with irrigation, low inputs with rain or low inputs with irrigation. Historical AgERA5 climate, 2001–2020. FAO's 30″ files for low-input maize in the two water systems have the same SHA-256 digest while the 5′ suitability files differ. Both low-input maize systems are withheld from this comparison. The cropland yield series uses a distinct FAO product.
Example source grid
https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAPSET/RES05-SIX30AS/GAEZ-V5.RES05-SIX30AS.HP0120.AGERA5.HIST.WHE.HILM.tif

Geography and accounting
Classify and match 30″ cells before any aggregation. The area weight is 100 × 6371.0072² × longitude width in radians × (sin north latitude − sin south latitude), in hectares. Keep every cell on FAO’s mapped exclusion grid (EXCL classes 1–6). Country assignment uses the cell centre. The world total includes cells outside national outlines, given separately under “outside”. A shoreline, small island, territory or disputed boundary can differ from other sources. Atlas coverage is 220 of 221 places. Vatican City has no matched area. The 90% graded cutoff for national rankings is an editorial choice. Selected country values remain visible below this threshold. Zero is a reported or computed zero. Missing values have no assigned area.

WHEHILM.json and other single-system files
Each country has 11 rows, numbered by the suitability class in the RES05-SIX30AS metadata. Row 0 has no data. Rows 1 through 8 cover very high (>85), high (>70), good (>55), medium (>40), moderate (>25), marginal (>10), very marginal (>0) and unsuitable (0). The upper bound is the previous class boundary. Rows 9 and 10 cover no cropland and water. Coverage divides the area of rows 1–8 by the area of all rows. Good or better combines rows 1–3. The index is specific to the crop and management system.
Each row has eight columns in hectares, rounded to 0.001 after summation.
  0  Total area in the class
  1  Protected areas, EXCL 2 and 3 (WDPA, 2022)
  2  Key biodiversity areas, EXCL 4 (BirdLife, 2022)
  3  Permanent wetlands, EXCL 5
  4  Tree cover above 80%, EXCL 6
  5  Cropland fraction, LC02, on EXCL 1 cells
  6  Grassland fraction, LC03, on EXCL 1 cells
  7  Shrub cover fraction, LC05, on EXCL 1 cells
Each EXCL cell carries one code. Columns 1–4 therefore reflect the label retained by FAO when designations overlap. Subtract columns 1–4 from column 0 to obtain the unflagged area. Columns 5–7 use fractional cover circa 2020, regardless of which crops were grown. For a rounding excess above 100%, scale the three cover fractions proportionally to sum to 100%. The remaining area is other cover. Round-off of national accounts can cause differences below 0.01 ha. The screen does not establish access to land, water, finance or infrastructure. Grass and shrub areas may already support livestock or ecosystems.

WHEHILM-all.bin, -outside.bin, -crop.bin, -grass.bin
Each 4320 × 2160 grid gives the area of the selected subset of good-or-better cells divided by the full 5′ cell, including water. Use the general Grids specification. Divide by 10 for percent. Code 1001 means positive but below 0.05%, 65535 means no graded cells, and 0 means no qualifying area among graded cells. The four subsets are all qualifying area, unflagged qualifying area, its cropland fraction and its combined grass and shrub fractions. National figures derive directly from 30″ data.

WHE-matched.json and other paired files
Keep cells graded 1–8 for the same crop in every published system. Each row gives hectares of all matched area, area outside exclusions, unflagged cropland and unflagged grass plus shrub cover for one combination of qualifications. The row number is a bit mask. Bits 1, 2, 4 and 8 mark index >55 under HRLM, HILM, LRLM and LILM, respectively. Maize uses only bits 1 and 2. Row 0 is graded in every system and above the threshold in none. Row 3 passes both high-input systems and neither low-input system. To calculate high-input irrigated-only area after exclusions, sum the second column wherever bit 2 is set and bit 1 is clear. Never add land totals across crops or systems.

Humidity and wet-bulb observations · humidity/
Contains public sector information licensed under the Open Government Licence v3.0.
https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
Met Office Hadley Centre. HadISDH.land 4.6.1.2024f and HadISDH.extremes 1.2.0.2024f. Observations from January 1973 to December 2024. Source files retrieved 22 December 2026. Data filtered and repacked by Doom Analysis.
Willett et al. (2014) https://doi.org/10.5194/cp-10-1983-2014
Willett (2023) https://doi.org/10.1007/s00376-023-2347-8 and https://doi.org/10.1007/s00376-023-2348-7
https://www.metoffice.gov.uk/hadobs/hadisdh/downloadLAND.html
https://www.metoffice.gov.uk/hadobs/hadisdh/downloadEXTREMES.html
https://www.metoffice.gov.uk/hadobs/hadisdh/

The Met Office flags 2025 editions as provisional following a change of observing network and reduced coverage. To keep one edition per record we use the 2024 editions for the full period. Station indices use 2 m land observations averaged within 5° cells. A single cell can span coastlines or borders. A coloured cell is the geographic container for its stations, including any water. Station counts vary by measurement, location and month. No national value is inferred.

The index.json file identifies each measure's variable, edition, input file, cell-month counts and number of 5° cells ever shown. Land variables comprise monthly mean relative humidity in % (rh), specific humidity in g/kg (q), dry-bulb air temperature in °C (temp) and wet-bulb temperature in °C (tw). Peak is a grid mean of station maxima (peak), in °C. For hot and wet25 through wet35, average the station percentages of days reaching at least 35°C dry-bulb or the specified wet-bulb threshold, respectively. These measures give neither the duration of a peak nor its effect on health or output. The reference column uses the published monthly climatology for 1991–2020. A difference of grid means can differ from a mean of station anomalies. Each station has its own climatology and reporting history.

Files follow the Grids convention above. Each file has 1,884 consecutive grids at 72 columns by 36 rows, northwest first. For month t = 12 × (year − 1973) + month − 1 (January = 1), read the following zero-based grid numbers.
  t          Monthly value from *_abs. Subtract 10,000 then divide by 100.
  624 + t    Number of reporting stations, an integer.
  1248 + t   Land means use *_combinederr, divide by 100 for two-sigma uncertainty in original units (percentage points for rh). Extreme indices use HQscore as an integer.
  1872–1883  January–December reference values from *_clims. Subtract 10,000 then divide by 100.
Code 65535 is missing. In percentages, 60001 denotes a positive value smaller than 0.005%. For extremes, the Met Office quality scale is 0 excellent, 1–4 good, 5–6 moderate, 7–9 poor and ≥10 very poor. We withhold actual values scored 7 or higher and retain their score and station count. The published climatology uses the source's full reference network. A count of stations without a value indicates a flagged month. Pin downloads contain all 624 months and the source address.

Egypt · irrigation accounts, purified water and mapped governorates
-----------------------------------------------------------------
Reproduce with uv run scripts/earth/egypt.py. The independent statistical data are in egypt/water.json. The editions field links each annual bulletin to the original CAPMAS PDF. Page numbers below refer to PDF pages. Figures are transcribed and aggregated from CAPMAS, Egypt's Central Agency for Public Mobilization and Statistics.

Irrigation, 2017–2020. Table 23 on pages 45, 45, 47 and 46 gives each crop and season at Aswan, at canal entrances and at the field in thousands of m³. Flows are estimated requirements. See the 2020 methodology on pages 10–11. The two increasing series are retained without a delivery ratio (summer soybean in 2019, winter chickpeas in 2020). Table 13 is eleven pages earlier than table 23 in each file. Each governorate row contains all seasons, winter, summer, Nile and fruit, in that order. Five governorates are absent. The 22 summer rows in 2020 sum to 3,000 m³ above the printed total.

Systems are the comparable flood, sprinkler and drip applications from tables 38–41, pages 64–67 of the 2020 edition, in thousands of m³. Crop output in thousands of tonnes is constant by design for the six crops named unambiguously in tables 42–44. Omit the row named “Fully”. Use the water quantities from tables 38–41 to recompute differences and kg/m³. The printed difference columns can vary by one unit. No national water saving, adoption rate, cost or recoverable fraction follows from this comparison. Drainage reuse is a separate account in million m³ for August 2019 through July 2020 (table 32). Total flows and return flows overlap. See Egypt's National Water Resources Plan, section on irrigation efficiency, https://faolex.fao.org/docs/pdf/egy147082.pdf#page=153

Purified water. Table 3 on PDF page 21 of each edition lists the total, HCWW, Suez Canal Authority and New Urban Communities Authority in that order. Each row gives pairs of annual million m³ and stations for all, seawater desalination, well desalination, artesian and surface water. The 2022/23 total exceeds the sum of its components by 0.4 million m³. The 2023/24 rows reconcile. Table 10 on PDF page 30 of the latter covers HCWW. After the total volume and count come four numbers for each source in the same order as table 3. They are annual production in million m³, reported daily rate and design rate in thousands of m³/day, then station count. Table 17 on PDF page 37 adds the two desalination categories for new cities in the four relevant governorates. The Suez Canal Authority has no desalination plants.

egypt/boundaries.json is a separate adapted database under ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/
© OpenStreetMap contributors via Wambacher, distributed by geoBoundaries. 2017 ADM1 polygons simplified by geoBoundaries, projected on a rectangular grid at 27° N and rounded for display. Source and licence in the file. https://www.geoboundaries.org/api/current/gbOpen/EGY/ADM1/

Aqueduct 4.0 · Seasonal pressure
Kuzma, S., M. F. P. Bierkens, S. Lakshman, T. Luo, L. Saccoccia, E. H. Sutanudjaja and R. van Beek (2023). Aqueduct 4.0. World Resources Institute, https://doi.org/10.46830/writn.23.00061
Adaptation under CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
Baseline, 1979–2019. https://www.wri.org/data/aqueduct-global-maps-40-data
Labels and codes at https://github.com/wri/Aqueduct40/blob/master/data_dictionary_water-risk-atlas.md and https://github.com/wri/Aqueduct40/blob/master/data_FAQ.md#water-stress
Run uv run scripts/earth/pressure.py. The input archive is pinned by SHA-256. It contains the 5 July 2023 tables and geodatabase.

aqueduct.bin holds gzip-compressed little-endian uint16 indexes at 4320 × 2160 with the first centre at 179°57′30″ W, 89°57′30″ N. Each cell takes its basin at the centre. 65535 is unassigned. Row indexes start at 0. Of 15,833 distinct profiles in the monthly file, 15,828 have a grid cell. Basin 353020 occurs twice in the monthly table with identical values and has no polygon in the monthly layer. Basins 132681, 232140, 283661 and 422981 have no cell centre. All five profiles remain available.
pressure.bin holds 15,833 rows of 40 little-endian float32 values, gzip-compressed. Field 0 is pfaf_id, then three blocks of 13 ratios for gross water stress (bws), depletion (bwd) and interannual variability (iav). Each block starts with the published annual indicator, followed by January to December. Annual ratios and categories are identical across aquifer and administrative divisions of each basin. The 564 additional IDs without annual stress data are excluded. Ratios preserve source categories after rounding to float32. Values in the CSV at a pin have eight significant digits or fewer.

The -1 value marks the category arid and low water use. Its raw placeholder of 1 in the tables is restored in the CSV with a separate status column. -9999 means missing, 9999 means severe scarcity. The high-stress count includes months in categories 3 or 4, including severe scarcity. It is undefined in 2,868 arid low-use basins. The published annual stress is weighted by demand. It is never reconstructed as a mean of the monthly ratios. The monthly files contain 5,144 severe-scarcity flags for each demand ratio. Among other rows, 4,630 stress and 1,889 consumption ratios exceed one even though the technical note describes a cap. These are grouped above 100% in the display and retained in the downloads. Coefficients of variation above one are shown numerically. These estimates cannot determine service interruptions, the cost of water or the volume reaching a particular farm.

Emissions, demand, carbon sinks and the atmosphere
-------------------------------------------------
Rebuild with uv run scripts/earth/emissions.py. The release manifest in scripts/earth/emissions-manifest.json gives the original URLs and SHA-256 checksums. The national files, emissions/{year}.json and emissions/{ISO3}.json, hold the same observations by place and by year respectively. Each observation contains a value and a source flag. Missing estimates are absent, zeroes are retained. The common country list has 221 entries. Each inventory covers its own set of territories. Historical entities without a direct match stay out of these comparisons. EDGAR areas use the convention below. Never sum the countries to reconstruct the world account.

Andrew & Peters, Global Carbon Project fossil CO₂ release 2026v11, https://doi.org/10.5281/zenodo.23667912
Adapted under CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
The fossil and industrial total covers coal, oil, gas, cement, flaring and other industry. The national series excludes international aviation and shipping fuels. Values are in million tonnes of CO₂, 1750–2025 with varying starts. The Kosovo code KSV is shown as XKX. Each annual sum agrees with reported components within 3.1 tonnes. All 22,263 nonmissing matched territorial values from 1850 agree within one tonne with the separate workbook after multiplying carbon by 3.664. Per-person measures use population in millions from the matching release after 1949. Earlier denominators have scale inconsistencies. A cumulative value in Gt requires every year from 1990 through the selected year and divides the total in Mt by 1,000.

Friedlingstein et al., Global Carbon Budget 2026, https://globalcarbonbudget.org/the-data-hub-2026/the-latest-gcb-data-2026/
The national consumption workbook uses multi-region input–output estimates of final demand from 1990 through 2024. See Peters, Davis & Andrew (2012), https://doi.org/10.5194/bg-9-3247-2012
Gap = consumption less territorial emissions in Mt CO₂. Positive figures mean consumption exceeds domestic emissions. The separate transfers series uses the opposite sign. Reversing its sign still leaves 207 of 4,183 differences above 10 tonnes, including 53 above 1 Mt. Both reported values remain visible in those cases. The negative estimates of consumption in Panama in 2006, 2008 and 2016 are omitted. Namibia's 1990 zero remains in the source series with no matched gap. National land-use change values average the public BLUE, OSCAR and LUCE estimates in the same year, 1850–2025. Positive means a net emission to air. The individual models can disagree in sign.
BLUE, Hansis et al. https://doi.org/10.1002/2014GB004997
OSCAR, Gasser et al. https://doi.org/10.5194/bg-17-4075-2020
LUCE, Qin et al. https://doi.org/10.1016/j.oneear.2024.04.002

The budget in carbon/world.json is from the Global Carbon Budget worksheet, annual 1959–2025, Gt C multiplied by 3.664 to give Gt CO₂. The fossil and industry term includes international fuels. The sheet separates cement carbonation from industrial emissions. Fossil and industry plus land-use change equals atmospheric growth plus ocean, land and cement uptake plus the signed imbalance. Multi-year values sum all years in range. The share added to air divides the sum of atmospheric growth by total releases. No projected values from the publisher are used. See also atmospheric CO₂ records from Scripps, https://scrippsco2.ucsd.edu/data/atmospheric_co2/ and Lan et al., NOAA, https://gml.noaa.gov/ccgg/trends/gl_gr.html

The seven carbon/*.bin files adapt the GCB 2026 gridded model means for 2016–25. Each is a north-first global grid with its western edge at 180° W. Decode gzip-compressed little-endian uint16 as (raw − 14000) / 10 tonnes CO₂ per km² per year. Code 65535 is unobserved, precision ±0.05. These model grids have different masks and adjustments from the annual global budget. Avoid summing their cells as if they were national inventories or complete global budgets. The two driver maps are differences of model runs. The effects can differ from net uptake because baseline fluxes and experimental definitions differ.
  land.bin · 720 × 360 · SLAND · kg C/m²/s × 1,000 × seconds/year × 3.664. The description includes a 2025 label. The file and the stated time window use 2016–25.
  landCO2.bin, landClimate.bin · 720 × 360 · Landflux_CO2, Landflux_CLIM · g C/m²/yr × 3.664.
  ocean.bin, seaCO2.bin, seaClimate.bin · 360 × 180 · fgco2_A, fgco2_CminusB, fgco2_AminusC · mol C/m²/s × 12 × seconds/year × 3.664. Reordered from 0–360° longitude. Mean year 365.3 days for this ten-year period.
  change.bin · 1440 × 720 · Landuse_Cflux · kg C/m²/yr × 1,000 × 3.664. Includes peat emissions. The source distributes OSCAR using BLUE's spatial pattern. The positive sign on this map means emissions, on the other six it means uptake or greater uptake.

European Commission, Joint Research Centre, EDGAR Community GHG Database, EDGAR_2026_GHG. © European Union 2026. https://edgar.jrc.ec.europa.eu/dataset_ghg2026
EDGAR CH₄ and N₂O only, adapted under CC BY 4.0. Crippa et al. (2026), JRC147815, https://doi.org/10.2760/7717504
Upstream inputs credited by JRC include IEA World Energy Balances (2025), Energy Institute Statistical Review, IATA, IFA, FAOSTAT, USGS commodity statistics and worldsteel Steel Statistical Yearbook (2026), with JRC modifications. No IEA-EDGAR CO₂ data are redistributed here.
The EDGAR country table at https://edgar.jrc.ec.europa.eu/report_2026 lists six combined areas under a single workbook code. The flag after a CH₄ or N₂O value lists the constituent ISO3 codes where this applies. FRA+MCO, ESP+AND, CHE+LIE, ITA+SMR+VAT, ISR+PSE and SDN+SSD each appear once, under their first code. The same combined observation is shown for every constituent. There is no allocation to individual members. The workbook's Serbia and Montenegro and Netherlands Antilles aggregates are excluded. The CO₂ inventories use their own reporting units.

Gg of each gas = kt of that gas. The IPCC 2006 worksheet splits some activities by origin. Sum their rows per code, year and territory, then reconcile with TOTALS BY COUNTRY. Activity shares use the matching national total. Three negative solid-fuel entries make the source splits for Mexican methane in 2023–25 unsuitable for shares. The national totals remain as published. Distinct gases cannot be added as if they were CO₂-equivalent.

NOAA Global Monitoring Laboratory, Annual Greenhouse Gas Index, 1979–2025 in carbon/world.json
https://gml.noaa.gov/aggi/aggi.html
https://gml.noaa.gov/aggi/AGGI_Table.csv
https://gml.noaa.gov/aggi/NOAA_MoleFractions_2026.csv
Annual mole fractions combine measurements with historical records. The table keeps effective radiative forcing in W/m² for six reported groups, the separately rounded total, the greenhouse gas index relative to 1990 and the equivalent CO₂ concentration. CO₂, CH₄ and N₂O dry-air mole fractions use ppm, ppb and ppb respectively. These atmospheric abundances are distinct from annual emission rates.

European timber accounts · timber.json
Eurostat, 17 December 2026 releases of FOR_VOL_EFA and FOR_AREA_EFA. Data adapted by Doom Analysis.
https://doi.org/10.2908/FOR_VOL_EFA
https://doi.org/10.2908/FOR_AREA_EFA
https://ec.europa.eu/eurostat/cache/metadata/en/for_eaf_esms.htm
The atlas maps the reporting codes in codes to 33 countries. Rows group year, supply class and measure. FOR covers all forests, FAWS forest available for wood supply and FNAWS forest unavailable for wood supply. Each value carries the status supplied by Eurostat. AREA is closing area in thousand hectares. Volume series are in thousand cubic metres. The site divides by 1,000 for million hectares and million m³.
Opening stock plus net increment less removals and irretrievable losses plus reclassifications and the balancing item gives closing stock. A stock change can have the opposite sign from increment less removals. The chart compares like classes within a country and year. It omits shares with a numerator above the reported total and ratios with a zero or missing base. The published rows remain available.

Texas water allocations · texas.json
Texas Water Development Board, 2027 State Water Plan, data summary workbook v1.
https://www.twdb.texas.gov/waterplanning/data/rwp-database/doc/2027StateWaterPlanDataSummaryWorkbook_v1.zip
https://www.twdb.texas.gov/waterplanning/rwp/planningdocu/2026/projectdocs/2026RWP_ExhibitD.pdf#page=48
2024 county outlines adapted from the US Census Bureau cartographic boundary files.
https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_5m.zip
The six array positions refer to 2030, 2040, 2050, 2060, 2070 and 2080. Each is a plan for meeting drought demand in that decade. County maps show receiving areas. Volumes come only from the workbook's 10,910 recommendations on tab 7. The 3,013 projects and the many-to-many links from tabs 8 and 9 describe infrastructure. They add no volume to the curve. Use the row fields to locate records.
One acre-foot is 1,233.48183754752 m³. Multiply annual acre-feet by this factor for m³/yr, and divide 2023 dollars per acre-foot by the same factor for dollars per m³. The price test uses unrounded values above zero. The curve excludes zero-price entries and identifies their volume separately. The five classes keep supply, conservation, storage and recharge, non-potable reuse, and other strategies separate. Excluding one shared project removes its linked allocations within the selected class, recipient, decade and price ceiling. This tests the dependence on that project. Actual completion, independent feasibility, reliability at a user's tap and retail tariffs remain unknown.

Further sources
Water storage, reservoirs and wells https://doomanalysis.com/atlas/earth/storage/readme.txt

Checking AQUASTAT percentages
https://www.fao.org/aquastat/en/overview/methodology/water-resources/
https://www.fao.org/faoterm/viewentry/en/?entryId=100431
The published observations retain their AQUASTAT codes, units and flags. The check on external dependence (4192) adds accounted surface inflow (4164) to accounted groundwater inflow (4452). Border river inflow already enters the surface account. Divide the sum by itself plus internal renewable supply (4157), then multiply by 100. In 718 of 10,572 reproducible country-years this inflow differs from net external supply (4182). Some downstream commitments can make net external supply negative.
The stress check (4550) divides freshwater withdrawals (4263) by renewable supply (4188) less environmental flows (4549), then multiplies by 100. There are 5,539 comparisons with the required inputs. Both checks require a positive denominator and agreement to within 0.005 percentage points before showing arithmetic. The remaining percentages keep the agency's value with no imputed inputs. The map shows internal renewable water per person (4158) separately from total renewable water per person (4190).
