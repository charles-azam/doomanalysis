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
