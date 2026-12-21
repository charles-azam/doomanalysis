Doom Analysis · Climate and terrain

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
