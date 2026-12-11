# Political inclusion and organized violence

[Country histories](https://doomanalysis.com/conflict/) · [Annual CSV](https://doomanalysis.com/conflict.csv) · [Separate retrospective test](https://doomanalysis.com/conflict-test/)

## Rebuild

From the repository root, after rebuilding the atlas country list in `src/data/atlas/series.json`, run

```sh
uv run pipeline/doom_pipeline/conflict.py --cache /tmp/atlas-conflict
node --experimental-strip-types --test tests/conflict.test.ts
```

The Python 3.13 script pins its own R-data reader and frame library. It accepts cached or downloaded files only when their SHA-256 digests match the reviewed bytes. To revise the snapshot, inspect the new releases, definitions, panel boundaries, outliers, licenses and tests before replacing hashes. The output is `src/data/atlas/conflict.json`. The CSV adds blank rows for every missing place-year. Both formats preserve source precision.

Accessed 11 December 2026. A second download into an empty cache reproduced the JSON with SHA-256 `86d6588f2f7c79211e5eb5b36312b32b6ad5ffd684a4b14086d56da0e5f7a6ba`. All years are calendar years 1989–2025. All inputs are revised historical series. Earlier public vintages may differ.

## What the importer reads

[UCDP OrganizedViolenceCY 26.1](https://ucdp.uu.se/downloads/organizedviolencecy/organizedviolencecy-261-csv.zip) · [Yilmaz, 2026, codebook](https://ucdp.uu.se/downloads/organizedviolencecy/UCDP_OrganizedViolenceCY_Codebook_261.pdf) · [Högbladh, 2026, GED codebook](https://ucdp.uu.se/downloads/ged/ged261.pdf).

Use the location of the fatal events. The government party can belong to a different country. UCDP reports deaths directly related to the violence. The three fields below exclude interstate fighting. The page never adds them to a wider mortality measure.

| Field | Publisher column stem | Unit |
| --- | --- | --- |
| intra | sb_intrastate_deaths | Deaths in intrastate state-based fighting |
| nonstate | ns_total_deaths | Deaths in fighting between non-state groups |
| civilians | os_total_deaths | Civilian deaths in one-sided violence by organized groups or governments |
| pairs | sb_intrastate_dyad_count | Opposing pairs with intrastate fighting |
| communal | ns_dyad_ids, linked to org | Opposing pairs in the communal subset of non-state fighting |

Take each death count from `_best` and report `_low` and `_high` alongside. The alternatives have no probability attached. Civilian deaths during fighting remain in that category. UCDP's zero means no qualifying fatality was recorded. An actor or pair must reach 25 deaths in a year to qualify. UCDP's country-year codebook says it excludes earlier subthreshold years and can include later years with fewer deaths. Reporting quality varies by place and time. The counts measure neither all violent deaths nor indirect consequences.

[UCDP Non-State Conflict 26.1](https://ucdp.uu.se/downloads/nsos/ucdp-nonstate-261-csv.zip) · [Pettersson, 2026, codebook](https://ucdp.uu.se/downloads/nsos/ucdp-nonstate-261.pdf). For each location-year, count distinct non-state pair IDs whose organizational level is 3, informal groups mobilized along communal identity lines. A zero in a covered row follows from the empty qualifying set. Check the ID count against the country-year row. All IDs have a match, and each ID has one consistent level across the release. Use this crosswalk only to classify pairs. The non-state dataset's fatality totals can span countries. We never allocate those totals to individual locations. A pair can appear in more than one place. This descriptive link uses the whole release and should stay outside historical prediction inputs.

[V-Dem Country-Year v16](https://doi.org/10.23696/vdemds26) · [V-Dem Institute R source at the release commit](https://github.com/vdeminstitute/vdemdata/tree/f4dd26922e658442524dfd954bf14f7ebe622d5d) · [V-Dem Codebook v16](https://www.v-dem.net/documents/70/codebook_v16.pdf), sections 1.3, 3.9.3.4, 3.13.1.2 and 3.15.1.1.

| Field | Variable | Higher values |
| --- | --- | --- |
| power | v2pepwrsoc | More equal distribution of political power across social groups |
| freedom | v2clrelig | More freedom to choose, change, practise and share a religion without restrictions by public authorities |
| polarization | v2cacamps | More antagonism between political camps in daily social life |

Use the unsuffixed measurement-model estimates on each variable's own standardized interval scale, with zero near the full sample mean. The country-year dataset aggregates by days. Estimates are based on expert assessments and carry measurement uncertainty. The `_codelow` and `_codehigh` fields mark the 68% highest posterior density interval. Require both bounds, the estimate and at least five experts (`_nr`), following V-Dem's preferred sample. Retain the coder count per measure. This filter disproportionately removes some years. Even the retained observations can change as the expert pool changes. Avoid comparisons of magnitudes across variables, comparisons of raw values across V-Dem releases and interpretations of these measures as proportions, group characteristics or evidence of causation.

## Match and coverage

Match UCDP Gleditsch and Ward numbers through the explicit table in the importer and V-Dem `country_text_id` through the atlas country list. Each place has at most one record from each source in a year. No backcasting, interpolation, predecessor apportionment, gap filling, world totals or population denominators. We use the publishers' units and cannot guarantee identical subnational boundaries or treatment of disputed and dependent territories.

* The importer's `FIRST` table starts series after transitions that would otherwise mix units, including German and Yemeni reunification, dissolution of predecessor states, Namibia, Eritrea, Timor-Leste and South Sudan. This deliberately sacrifices some usable observations, including Indonesian observations before 2003. The Serbia and Kosovo series start in 2009. The cuts apply to both sources. Special territories with their own identifiers stay separate. A missing territory never inherits a state's value.
* No atlas match for Taiwan, the Vatican or historical East Germany, Czechoslovakia or South Yemen as separate units. UCDP lists Israel and has no separate country row for the Palestinian territories. We withhold ID 666 and do not attempt to split its deaths. V-Dem has separate West Bank and Gaza units. Its PSE code covers the West Bank alone, so neither series represents the combined atlas territory.
* V-Dem codes Somaliland separately. No combined estimate for Somalia is shown. Tanzania uses the TZA series, with no combination with Zanzibar. Retain Hong Kong as its own V-Dem unit.
* 217 atlas places, 22 without any retained record. 6,920 UCDP country-years and 193 in 2025. Political power has 5,585 retained estimates, religious freedom 5,760 and polarization 5,693. In 2025 the corresponding counts are 114, 105 and 111.
* The three opening charts use the same 158 places with all three UCDP counts in every year. For each category and year, count those places whose best estimate exceeds zero. A place can count in several charts. This sample excludes countries with territorial breaks and is unsuitable for a world total. The annual country tables include the other places.

## Checks and unresolved issues

The three largest absolute annual death-count changes within the retained country histories were checked against raw rows. Ethiopia's intrastate estimates fall from 163,210 in 2022 to 1,725 in 2023. Syria's non-state estimates rise from 1,227 in 2013 to 10,413 in 2014. Rwanda's one-sided estimates rise from 624 in 1993 to 770,581 in 1994. Armenia in 2022 has an inverted published intrastate range, low 154 and high 153, with a best estimate of 154. Keep the best value and omit both bounds. Fail on any newly inconsistent range.

For the political variables the largest adjacent-year changes match the input file for Afghanistan in 2020–21 (power 0.440 to −2.472), Bulgaria in 1989–90 (freedom −2.393 to 1.285) and Burundi in 1992–93 (polarization −0.700 to 2.099). France in 2025 has four coders on power and freedom and five for polarization. Only the last qualifies. Of 28 non-state pairs in Nigeria in 2025, 19 have organizational level 3. The 1,531 non-state deaths are for the wider category.

## Attribution and reuse

[Uppsala Conflict Data Program, Uppsala University](https://ucdp.uu.se/downloads/) distributes the two UCDP datasets under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [V-Dem Institute, University of Gothenburg](https://www.v-dem.net/data/the-v-dem-dataset/) distributes the V-Dem dataset under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Doom Analysis selected columns and years, filtered rows, matched places and pairs, and derived counts. The combined data extract, CSV and adapted figures are released under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The original datasets remain under their publishers' licenses.

* Shawn Davies, Therése Pettersson and Magnus Öberg (2026). [Organized violence 1989–2025, and violent political protests](https://doi.org/10.1093/jopres/xjag046). Journal of Peace Research 63(4).
* Ralph Sundberg and Erik Melander (2013). Introducing the UCDP Georeferenced Event Dataset. Journal of Peace Research 50(4), 523–532.
* Ralph Sundberg, Kristine Eck and Joakim Kreutz (2012). Introducing the UCDP Non-State Conflict Dataset. Journal of Peace Research 49(2), 351–362.
* Michael Coppedge, John Gerring, Carl Henrik Knutsen, Staffan I. Lindberg, Jan Teorell, David Altman, Fabio Angiolillo, Michael Bernhard, Agnes Cornell, M. Steven Fish, Linnea Fox, Lisa Gastaldi, Haakon Gjerløw, Adam Glynn, Ana Good God, Allen Hicken, Katrin Kinzelbach, Joshua Krusell, Kyle L. Marquardt, Kelly McMann, Valeriya Mechkova, Juraj Medzihorsky, Anja Neundorf, Pamela Paxton, Daniel Pemstein, Josefine Pernes, Johannes von Römer, Brigitte Seim, Rachel Sigman, Svend-Erik Skaaning, Jeffrey Staton, Aksel Sundström, Marcus Tannenberg, Eitan Tzelgov, Yi-ting Wang, Tore Wig, Steven Wilson and Daniel Ziblatt (2026). [V-Dem Country-Year Dataset v16](https://doi.org/10.23696/vdemds26). Varieties of Democracy Project. See also Coppedge et al. (2026), V-Dem Codebook v16.
* Daniel Pemstein, Kyle L. Marquardt, Eitan Tzelgov, Yi-ting Wang, Juraj Medzihorsky, Joshua Krusell, Farhad Miri and Johannes von Römer (2026). The V-Dem Measurement Model: Latent Variable Analysis for Cross-National and Cross-Temporal Expert-Coded Data. V-Dem Working Paper 21, 11th edition. University of Gothenburg, Varieties of Democracy Institute.
