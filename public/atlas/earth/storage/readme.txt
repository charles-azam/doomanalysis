Doom Analysis · Water storage · December 2026

Three independent historical records use different units and spatial footprints. The basin estimate already includes reservoirs and groundwater. Adding these series would count water twice. None gives a sustainable rate of withdrawal.

Water on land
https://www2.csr.utexas.edu/grace/RL0603_mascons.html
Himanshu Save (2020). CSR GRACE and GRACE-FO RL06 Mascon Solutions. https://doi.org/10.15781/cgq9-nh24
Save, Bettadpur and Tapley (2016). High resolution CSR GRACE RL05 mascons. https://doi.org/10.1002/2016JB013007
Data downloaded from UT Austin Center for Space Research, http://www2.csr.utexas.edu/grace
FAO major basins, geographic sources and grid conventions at https://doomanalysis.com/atlas/earth/readme.txt

mass.json contains the 262 observation windows from the CSR release 6.3 all-corrections field through October 2026. Each date triple contains the UTC midpoint day, first day and last included day. Each observation spans a window. Some months are absent. October 2011 and April 2015 each have two midpoints.

We intersect the CSR land mask with FAO basin IDs using 5 arc-minute cell centres. The parent 0.25° cells present a coarser gravity solution. They cannot resolve individual places within a basin. The 125 drainage areas with at least 200,000 km² of matched land and at least 90% matched coverage are shown. The gzip file basins.bin gives 2160 × 4320 little-endian uint16 IDs north to south, west to east. 65535 is unreported. The map colour applies to the whole basin. The raster outlines include unmatched cells.

Each basin has area and matched land in km², and an mm array of area-weighted liquid water equivalent anomalies relative to the 2004–09 mean. We use ellipsoidal cell areas (equatorial radius 6378.1363 km, reciprocal flattening 298.257223563) and multiply the original cm by ten. No further smoothing or rescaling. Rounding is to 0.001 mm for repeatable arithmetic, with no implication of measurement precision. For a seasonal comparison, subtract the mean of the six same-month values in 2004–09. Volume anomaly in km³ equals mm difference times matched land area divided by one million. The signal includes snow, ice, soils, surface water and groundwater.

Reservoirs
Yao Li (2023). Global Reservoir Storage (GRS) dataset. https://doi.org/10.5281/zenodo.7855477
Li et al. (2023). https://doi.org/10.1038/s41467-023-38843-5
Lehner, Beames, Mulligan, Zarfl, De Felice, van Soesbergen et al. (2024). Global Dam Watch database version 1.0. https://doi.org/10.6084/m9.figshare.25988293.v1
https://www.globaldamwatch.org/ · Technical guide https://ndownloader.figshare.com/files/47913739
This product incorporates data from the GDW database © Global Dam Watch (2024).
Both source datasets carry CC BY 4.0. https://creativecommons.org/licenses/by/4.0/

reservoirs/locations.json contains selected GDW attributes and river-network points matched to GRS by GRanD v1.3 identifier. The point does not describe the shoreline. A site with multiple countries has a single time series. The register value is GDW capacity converted to km³. The GRS reference is the median of 100 × volume / percent full for months with positive storage. We checked the inferred reference is constant within 0.000001 km³ and the sum over all 7,245 series rounds to the study total of 6,658 km³. Published estimates use the original denominator even when the later dam register differs.

We withhold 56 sites whose reference point was over 5 km from the older inventory in a location check (111.2 km per degree, longitude scaled by cosine of latitude). Of the remaining 7,189, 6,674 have all 240 monthly entries. There are 1,672,326 monthly estimates from 1999–2018, including 589,542 interpolated and 10,622 initial filling flags. Estimates use imagery and area-volume relationships. In the 277-site validation data, Li et al. reported mean individual normalized RMSE of 22.45% and a combined storage error of 4.15% by the same measure. Interpolation and impoundment flags are independent. Same-month medians and minima omit missing and initial filling periods. They include interpolated estimates.

Each reservoirs/YYYY.bin is gzip-compressed, little-endian uint16, 12 months × 7,321 slots. Index a row with the original GRanD ID. Missing is 65535. Otherwise floor(value / 10001) is a flag mask (1 for interpolation, 2 for impoundment). The remainder divided by 100 gives percent full. Map volume is approximate because of this rounding. Each reservoirs/hN.bin uses gzip-compressed little-endian float32 for 48 sites × 240 months × 3 values. N is the floor of GRanD ID divided by 48. The site slot is the remainder. Each month contains the same packed flag/percentage, the original volume in km³ and surface area in km². Ignore both quantities when the first value is 65535. plants.json pairs reservoir IDs with the country, plant identifier and plant name from the hydropower chapter. Multiple generators can share a reservoir.

Groundwater
Jasechko et al. (2024). Rapid groundwater decline and some cases of recovery in aquifers globally. https://doi.org/10.1038/s41586-023-06879-8
Figures 2–4 https://static-content.springer.com/esm/art%3A10.1038%2Fs41586-023-06879-8/MediaObjects/41586_2023_6879_MOESM3_ESM.zip
Supplementary Table 16 https://doi.org/10.5281/zenodo.10003697
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
Geographical navigation uses Natural Earth 1:50m boundaries. https://www.naturalearthdata.com/

aquifers.json contains 1,693 systems in the order of the Figure 2 archive. The median trend in depth to groundwater in m/year for 2000–22 is rate. A positive value means the water level fell. Where available, earlier gives the 1980–2000 trend. The difference in rates is the later minus the earlier rate for the 542 matched systems. A matched aquifer need not have identical monitoring sites in both periods. Depth change cannot give a storage volume without additional information about geology.

The archive yields 616 systems with rate strictly above 0.1 m/year. The paper reports 617. Two entries are exactly 0.1. We leave the disagreement visible. Both yield 210 above 0.5 m/year. 608 systems have fewer than ten wells and 112 use one well. The sample is geographically uneven. Counts of systems or wells do not measure a share of the world's groundwater.

n is the later sample size. deep and fast are percentages of monitored wells with increasing depth and depth increasing over 0.5 m/year respectively, from Table 16. crop gives the source's 2015 cropland percentage and aridity the ratio of precipitation to potential evapotranspiration. area is in km². The point lies within a mapped polygon. aquifer-lines.json gives simplified outlines in longitude and latitude, tolerance 0.009°, rounded to four decimal places. For navigation we include the largest country overlap and any other overlap of at least 5% of the system, measured before simplification. No well locations or national extrapolations are supplied.
