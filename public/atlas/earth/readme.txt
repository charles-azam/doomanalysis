Doom Analysis · Planet data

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
