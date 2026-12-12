# Organized violence by place and party

[Struggles](https://doomanalysis.com/struggles/) · [Records CSV](https://doomanalysis.com/struggles.csv) · [Example in Egypt](https://doomanalysis.com/struggles/?country=EGY&year=2022&pair=14677)

## Rebuild

From the repository root run

```sh
uv run pipeline/doom_pipeline/struggles.py --cache /private/tmp/atlas-struggles
node --experimental-strip-types --test tests/struggles.test.ts
```

The Python 3.13 script imports the atlas’s place crosswalk, boundary cuts and two source hashes from `conflict.py`. It can share its cache with that importer. Every download and cached input must match the pinned SHA-256 digest. The output is `src/data/atlas/struggles.json`. A fresh cache reproduced SHA-256 `12630fa49fbab29629c59a32df1745f06d3312925b2c8547bfd49e9d6310630a`. The CSV exports one row per location, year and pair with at least one event. See the JSON for the complete location coverage intervals. The old project’s `npm run struggles` is unrelated.

Accessed 12 December 2026. All five datasets are Uppsala Conflict Data Program (UCDP), Uppsala University, version 26.1. All years are calendar years 1989–2025. Historical estimates can change in later releases. No forecasts, contemporary monitoring or causal judgments enter this view.

## Extraction

* [Georeferenced Event Dataset](https://ucdp.uu.se/downloads/ged/ged261-csv.zip) · [Högbladh, GED codebook](https://ucdp.uu.se/downloads/ged/ged261.pdf). Read every event once, including events in years below the threshold. Group by `country_id`, `year`, `dyad_new_id`. Retain the number of records and the sums of `best`, `low`, `high` deaths separately. Retain the publisher’s conflict ID, both side names and IDs, and type of violence. Only country-level aggregates leave the importer. The UI’s annual and pair totals sum the selected rows’ best estimates. Different locations for a given pair carry distinct events. No foreign deaths are reassigned to an actor’s home country.
* [OrganizedViolenceCY](https://ucdp.uu.se/downloads/organizedviolencecy/organizedviolencecy-261-csv.zip) · [Yilmaz, codebook](https://ucdp.uu.se/downloads/organizedviolencecy/UCDP_OrganizedViolenceCY_Codebook_261.pdf). Reconcile every GED pair to exactly one country-year dyad list for intrastate, interstate, non-state or one-sided violence. Compare all three estimate sums for every location-year and category. Require contiguous, unique coverage years before compressing them to start and end. A covered observation with no matching deaths has a displayed zero. Keep uncovered years missing. 333 pair rows also have best zero with higher alternatives. Absence of a record does not establish peace.
* [Dyadic Dataset](https://ucdp.uu.se/downloads/dyadic/ucdp-dyadic-261-csv.zip) · [Pettersson, codebook](https://ucdp.uu.se/downloads/dyadic/ucdp-dyadic-261.pdf). Require unique pair-year and consistent conflict ID. Use `type_of_conflict` 2 for interstate, 3 for internal, 4 for internal with foreign state troop participation. For the 2,536 matched location-pair-years retain `incompatibility` 1 for territory, 2 for government or 3 for both. It records the contested issue. It cannot establish why people fought. The remaining 1,191 state-based rows keep the country-year classification and no issue. This includes 1,131 internal rows where intervention is unknown. A label from another year is never carried across. The primary parties remain the same pair when outside states join.
* [Non-State Conflict](https://ucdp.uu.se/downloads/nsos/ucdp-nonstate-261-csv.zip) · [Pettersson, codebook](https://ucdp.uu.se/downloads/nsos/ucdp-nonstate-261.pdf). All non-state pairs match a single value of `org` across the release. Code 1 denotes formally organized groups, 2 informal supporters of political or other organizations, 3 groups mobilized along communal identity lines. This classification uses the whole release and is unsuitable for historical prediction inputs. One-sided rows show the perpetrator and civilian target separately from opposing pairs.
* [Actor Dataset](https://ucdp.uu.se/downloads/actor/ucdp-actor-261-csv.zip) · [Pettersson, codebook](https://ucdp.uu.se/downloads/actor/ucdp-actor-codebook-261.pdf). Read the actor file as Windows-1252. Keep the GED labels alongside optional English expansions matched by actor ID and exact name. Require either the original label or a unique match in an equally long parallel list of changed names. Skip empty, redundant or visibly damaged translations. UCDP’s standardized labels may cover earlier names. No claims about entire communities follow from an actor label.

## Limits and checks

The qualifying pair or perpetrator must reach 25 deaths in a year. GED also retains events below that annual threshold. Reporting and attribution differ over time and by place. Estimates cover direct deaths including civilians killed in fighting. They exclude indirect mortality. Low and high values are alternative fatality estimates with no probabilities. See the [companion panel](conflict.md) for country-year definitions and geography. Both views reproduce UCDP’s published counts on their common sample.

The 417,968 events give 10,483 location-year-pair rows for 1,838 UCDP pair IDs across 7,132 covered location-years. The complete year 2025 has 196 reporting units, including units absent from the basemap. Its 378 records sum to 245,464 estimated direct deaths. The number of reporting units changes over time. The Equal Earth map has fixed powers-of-ten bands and present-day Natural Earth outlines via world-atlas. A hatch marks locations without separate mapped figures. Small territories and early reporting units remain selectable. A name match or geographic proximity never assigns an event to a modern state.

* Preserve the same starts for current atlas places as in `conflict.py`. Keep earlier observations under separate GW keys. GED country 666 contains records in Israeli districts, Gaza and the West Bank. The list therefore labels it as a combined reporting unit. Neither current map shape receives that total. The CSV preserves the publisher’s label and ID.
* Check extremes and category boundaries. Rwanda’s government against civilians in 1994 sums to 759,638 deaths, against the entire 1994 location sum of 772,463. Ethiopia’s government and TPLF in 2022 sum to 162,403. Russia–Ukraine in 2025 has 90,323 deaths in Ukraine and 4,418 in Russia. Nigeria has 19 communal pairs with 1,005 estimated deaths in 2025, including 388 for the Fulani–Tiv pair. Congo’s M23 against civilians in 2013 retains all 19 events across both GED active-year flags. Only the publisher’s actual location and pair keys determine membership.
* Five grouped upper sums fall below best. Omit both bounds in these rows and preserve best. Eritrea 1998 and Ethiopia 2000 concern dyad 865. Armenia 2022 concerns 833. Russia 2024 and 2025 concern 14117. The script checks the exact triples and rejects new inversions. On any update, recheck the crosswalk, panel coverage, names, sample counts, outliers, licensing and release definitions before accepting new hashes.

## Credit and reuse

[UCDP download center](https://ucdp.uu.se/downloads/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Doom Analysis grouped events, matched geographic units and actor names, filtered variables and calculated annual sums. The derived data, CSV and adapted figures use the same license.

* Davies, Shawn, Therése Pettersson and Magnus Öberg (2026). [Organized violence 1989–2025, and violent political protests](https://doi.org/10.1093/jopres/xjag046). Journal of Peace Research 63(4).
* Sundberg, Ralph and Erik Melander (2013). Introducing the UCDP Georeferenced Event Dataset. Journal of Peace Research 50(4), 523–532.
* Harbom, Lotta, Erik Melander and Peter Wallensteen (2008). Dyadic Dimensions of Armed Conflict, 1946–2007. Journal of Peace Research 45(5), 697–710.
* Sundberg, Ralph, Kristine Eck and Joakim Kreutz (2012). Introducing the UCDP Non-State Conflict Dataset. Journal of Peace Research 49(2), 351–362.
