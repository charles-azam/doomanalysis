# Societies · representation, conflict and relations

Snapshot of 22 December 2026. The map selector contains 221 countries and territories. Coverage counts below use each source’s reporting periods and geographic units. A blank can mean an absent country, year, question, observation or denominator. Recorded zeros survive the import. The country ID identifies a place on the map. The original codes, dates and named organizations govern historical joins.

## Four checks from the published pages

1. [France and Germany in 2024](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU&year=2024#votes) agreed on 68 of 70 comparable UN General Assembly votes. One or both abstained on another 24. One had no vote recorded on another resolution. For [France and Algeria](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA&year=2024#votes) the corresponding agreement was 36 of 64. Each resolution opens the UN record.
2. [Lebanon in the Taif period](https://doomanalysis.com/societies/lebanon/?period=taif&actor=amal) separates negotiating parties, fighting, governing and external support. [District lists](https://doomanalysis.com/societies/lebanon/#districts) compare the 2018 and 2022 votes with the seats won. An electoral list can include opponents in another district.
3. [Trust across religions](https://doomanalysis.com/societies/politics/?country=LBN&measure=religion&peer=CHE) uses the study’s own response categories, weighted denominator and field dates. The source tables yield 46.5% for Lebanon and 73.1% for Switzerland answering completely or somewhat. These estimates concern respondents’ answers. The site assigns no attitudes, political behaviour or loyalties to identity categories.
4. [France and Germany in UNIFIL](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU&year=2016&mission=UNIFIL#contingents) show the months when each contributed personnel. In the archived series November has a gap. The later dated UN figures are independent checks.

## Reproducibility

Run from the root of the repository. Scripts cache the source files under `$ATLAS_CACHE/relations`, by default `$TMPDIR/doom-atlas/relations`. Use a fresh cache or `--refresh` to recheck original sources. Current providers sometimes revise old values. Inspect every changed checksum, reconciliation and date before replacing a release. A rebuild from cached inputs reproduced 27 compressed extracts and the India tally byte for byte. The trade and peace agreement extracts also matched under two Python hash seeds. The app reads them through static JSON routes in `src/pages/atlas/relations`.

```sh
for source in conflict incidents pairs treaties parline politics lebanon missions switzerland representation coalitions
do
  uv run "scripts/relations/$source.py" || exit 1
done
for source in alliances europe peacekeeping peacemaking
do
  uv run --python 3.13 "scripts/relations/$source.py" || exit 1
done
for source in values governance multilateral india
do
  uv run --python 3.13 --with pypdf==7.4.2 "scripts/relations/$source.py" || exit 1
done
uv run --python 3.13 --with openpyxl --with pypdf==7.4.2 scripts/relations/opinion.py
node --experimental-strip-types --test tests/relations*.test.ts
node --experimental-strip-types scripts/relations/coverage.ts --check
```

The OECD importer consumes the SDMX extract produced by `politics.py`. The trade importer compares every 2025 value with the existing Economy data. Migration stocks come from the separate Societies migration import. The national sources, diplomatic acts, historical jurisdiction notes, actor identities, selected events and treaty names are individually cited in `src/data/atlas/relations/*.ts`. They require editorial review when new evidence appears. The executable coverage audit uses the app’s metric functions. Run it with `--write` after a reviewed data change to replace only the tables below the marker.

## Representation and public opinion

- [IPU Parline](https://data.ipu.org/data-tools/api/) supplies 586 full renewals in 192 countries. Across all years 494 have party lists, 370 report whether power changed hands and 311 identify governing parties. Repeated identical party codes were collapsed. The largest party share requires a reconciled total. In Denmark the separately sourced tally covers 175 seats in Denmark proper. National sources identify the chamber, election round and vote base in `national.ts`. France’s first-round vote share and final seat share measure different stages. IPU adaptations retain [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- [Döring and Manow, ParlGov](https://doi.org/10.7910/DVN/2VZ5ZC) supplies elections and cabinet start dates from the 12 August 2024 release, CC0. [V-Party 2](https://doi.org/10.23696/vpartydsv2) records 8,747 party observations, of which 6,788 have a vote share. Roles distinguish leading the government, a ministry, outside support and opposition. The two archives use separate identifiers. No fuzzy name match combines them.
- [V-Dem 16](https://doi.org/10.23696/vdemds26) provides 12 measures with 68% model intervals. These are expert assessments. A high polarization value means greater division. The two Palestinian regional series stay separate. We cut country series at the documented changes to their units. [V-Dem and V-Party terms](https://v-dem.net/about/faq/) require [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) for the adaptations. The [pinned release](https://github.com/vdeminstitute/vdemdata/tree/f4dd26922e658442524dfd954bf14f7ebe622d5d) contains the input files.
- [EVS and WVS Joint Dataset](https://doi.org/10.4232/1.14320) provided 2,953 published weighted distributions from 102 samples, 66 WVS and 36 EVS. We used the [June 2024 table report](https://access.gesis.org/dbk/69549?download_purpose=-99) and [documentation](https://access.gesis.org/dbk/69548?download_purpose=-99). The 2017–22 release includes fieldwork finishing in 2023. No microdata are published. Response shares keep nonresponse in the denominator. The app offers both studies where available and defaults to the later study. It omits unasked or entirely missing questions. [Study attribution and conditions](https://www.worldvaluessurvey.org/WVSEVSjoint2017.jsp) apply to noncommercial research.
- [OECD Survey on Drivers of Trust](https://doi.org/10.1787/9eb63fec-en) and [SDMX tables](https://sdmx.oecd.org/public/rest/data/OECD.GOV.GIP,DSD_GOV_INT@DF_GOV_TDG_2025,1.0/?format=csvfilewithlabels) cover 90 waves in 39 places. Reported samples sum to 184,389 interviews across waves. We keep 3,138 published estimates and the original StatLink sheet references. Some 2021 fieldwork occurred in 2020 or 2022. Each subgroup gap requires the two published percentages for that comparison. France lacks the group discrimination split. We withheld two 2021 national government proxies, a 2021 political alignment comparison with an inconsistent note, a nonstandard Irish age group and a 2025 government-by-age chart with an inconsistent note. The latter is distinct from the 2025 parliament comparison. Four extra workbook samples lacked survey metadata. [OECD terms](https://www.oecd.org/en/about/terms-conditions.html) apply to statistics. The 2026 report is CC BY 4.0.
- Eurostat EU-SILC provides 17,628 published estimates in 37 places. The six metrics use table pairs ilc_pw03/04, ilc_pw06/07, ilc_pw10/11 and ilc_scp19/20. Age and sex totals differ from the household table in 79 overlapping cases. Each view retains its own reference population. All French general trust observations have a low-reliability flag. We preserve breaks, provisional and reliability flags on the chart and in the table. [Eurostat conditions](https://ec.europa.eu/eurostat/help/copyright-notice) limit reuse for the UK and Kosovo to noncommercial purposes. The atlas selected and reformatted the data. Eurostat bears no responsibility for the analysis.

### Elections and cabinet appointments

[Krause, Döring, Stoppe and WZB Berlin, Political Parties, Presidents, Elections and Governments](https://doi.org/10.7910/DVN/5OAH7P) · PPEG 2025v1, Harvard Dataverse V1, CC0 1.0. The importer pins the three [publisher](https://ppeg.wzb.eu/) ZIP checksums and checks their R files and manuals against the repository. This archive ends in 2025. It does not show who is in office today.

- The [parliamentary return](https://ppeg.wzb.eu/www/ppeg_parl_2025v1.zip) has 12,577 rows across 1,100 elections in 73 countries. PPEG’s first-round votes and final seats, list votes or tier-weighted returns follow the [electoral system](https://ppeg.wzb.eu/www/codebook_ppeg_parl_2025v1.pdf#page=6). Party or pact IDs are local to the source. Its Manifesto Project party family codes apply to the observation. They say nothing about individual voters. We flag estimated votes for 134 elections. In 755 single-tier elections unestimated integer counts exhaust the valid total and yield the reported shares. The combined view displays a count only if party ID, seat count and vote share all match. Exactly 221 IPU renewals share a first or last polling date with a PPEG election. Links join these dates without combining the two files’ party groups.
- The [government register](https://ppeg.wzb.eu/www/ppeg_gov_2025v1.zip) defines 2,044 cabinet starts, all with [combined rows](https://ppeg.wzb.eu/www/ppeg_comb_2025v1.zip). A further combined record for Peru on 11 November 2020 lacks a register entry and is excluded. Five elections have no cabinet match. Every poll and each of the 2,044 combined records reconciles to the full seat count. The 25,089 combined rows keep alliances separate from individual parties, including 176 support rows across 106 cabinets. The register is shown separately where the matching changed labels, constituent parties or counts. Ministerial allocations reconcile to their totals for all 1,565 documented cabinets. The [manual](https://ppeg.wzb.eu/www/codebook_ppeg_comb_2025v1.pdf#page=11) warns that reshuffles and support agreements have uneven coverage.
- For 19 cabinets the [government seat note](https://ppeg.wzb.eu/www/codebook_ppeg_comb_2025v1.pdf#page=13) identifies an adjustment or qualification. Government seat totals can reflect independent members or party changes since election day. For [Japan in April 2000](https://doomanalysis.com/societies/politics/?country=JPN&cabinet=2000-04-05#coalitions) the register reports 260 governing seats and the combined file 281. For [Georgia in November 2024](https://doomanalysis.com/societies/politics/?country=GEO&cabinet=2024-11-28#coalitions) the combined file labels Georgian Dream as support while the register places it at the head of government. Both disagreements appear at the figures.
- [Sweden in 2022](https://doomanalysis.com/societies/politics/?country=SWE&cabinet=2022-10-18&caucus=SE25#coalitions) separates [103 cabinet-party seats](https://www.val.se/english/election-results/elections-to-the-riksdag-and-regional-and-municipal-councils/election-results-2022) from the [73 seats held by the support party](https://www.government.se/speeches/2022/10/statement-of-government-policy/). The [Riksdag’s division on 17 October](https://www.riksdagen.se/en/news/articles/2022/oct/17/ulf-kristersson-approved-as-prime-minister_cms40110c18-74aa-4e0b-a28e-19df166633dben/) independently records 176 for, 173 against. PPEG dates inauguration to 18 October. [France in 2024](https://www.archives-resultats-elections.interieur.gouv.fr/resultats/legislatives2024/ensemble_geographique/) uses candidate labels in official results. PPEG’s grouping of the same seats into electoral blocs differs. [Germany in 2025](https://www.bundeswahlleiterin.de/en/bundestagswahlen/2025/ergebnisse/bund-99.html) reports CDU 164 and CSU 44. PPEG combines them under DE36. In [India in 2024](https://www.presidentofindia.gov.in/press_releases/press-communique-13) the cabinet is coded to the NDA alliance, an additional reason to retain the separate election rows.

### Parliamentary representation

- [IPU Parline](https://data.ipu.org/data-age-data-tools/) compiles legislative ages at renewal and records changes at specific dates. The [chamber API](https://api.data.ipu.org/v1/chambers/LB-LC01?fields=age_sex_breakdown,age_sex_unavailable,total_members_in_breakdown,total_younger_45&date_range%5Bfrom%5D=2022-05-31&date_range%5Bto%5D=2022-06-01) gives 768 dated age profiles in 182 countries through 1 December 2026. All 30 age-by-sex cells reconcile to the total and the three cumulative age cutoffs. Effective dates can also represent revisions or repeated tallies. A separate average-age field lies outside the range implied by the bands in 29 profiles even with a half-year rounding allowance. We use the observed median band instead. Exactly 420 records match a full election return on chamber code and first sitting date. Both the 40 and 45 cutoffs in the [December release](https://api.data.ipu.org/v1/reports/age-brackets?month=12&year=2026) reconcile with member counts in all 198 covered chambers.
- The [UK July 2024 return](https://api.data.ipu.org/v1/chambers/GB-LC01?fields=age_sex_breakdown,age_sex_unavailable,total_members_in_breakdown,total_younger_45&date_range%5Bfrom%5D=2024-07-09&date_range%5Bto%5D=2024-07-10) has 523 known ages and 127 missing. Its 223 MPs aged 45 or younger correspond to 42.64% of known ages. There are 26 profiles with explicit missing counts exceeding 10% of known and missing cases together. An omitted missing-age field stays blank. Service counts and the [women’s ranking](https://data.ipu.org/women-ranking/?date_month=1&date_year=2026) are monthly snapshots. Shares use current counts before rounding.
- [SDG 16.7.1(a)](https://unstats.un.org/sdgs/metadata/files/Metadata-16-07-01a.pdf#page=12) uses the group’s share in the chamber divided by its share of the population at or above the minimum age for office. Local electoral eligibility rules differ. The UN series use IPU Parline with World Population Prospects figures for 2020 in the 2022 report, 2021 in 2023–24 and 2023 in 2025–26. No population year is inferred for 2021. All 1,350 numerical country-age ratios match [IPU’s two spreadsheets](https://data.ipu.org/dataset/2021-2023-sdg-16-7-1a-ratio-of-youth-in-parliament/) within publication rounding before filtering. The [Lebanon return](https://unstats.un.org/SDGAPI/v1/sdg/Series/Data?seriesCode=SG_DMK_PARLYTHR_LC&areaCode=422&timePeriod=2026&pageSize=200) includes overlapping 40 and 45 cutoffs.
- We omit suspended chambers and the inactive Tunisian chamber in January 2023. Guinea’s transitional body appears in the January 2022 report with a later start date and is excluded. The Turkmenistan 2023 ratio is withheld because the source note names an unrelated legislature. Of 1,169 January country-chamber returns with a count at age 45 or below, 1,087 match dated profiles on the age numbers and shares after rounding, 62 differ, and 20 lack a matching date or comparable share. No annual total is filled from a different source. Data are descriptive and assign no interests or political preferences.
- IPU [Speaker and chair reports](https://unstats.un.org/sdgs/metadata/files/Metadata-16-07-01a.pdf#page=10) record offices. The 2026 age splits overlap. The import checks counts before retaining the split at 45 only. A single portfolio can have multiple chairs, and one committee can cover multiple subjects. Of 8,305 annual office rows, 134 are for [joint committees](https://unstats.un.org/SDGAPI/v1/sdg/Series/Data?seriesCode=SG_DMK_PARLCC_JC&areaCode=372&timePeriod=2026&pageSize=200). Sex or age unknown, a vacancy, no committee and missing records remain distinct. All IPU-derived tables, including the Parline observations via the UN Statistics Division, are separately attributed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

### Verifying a vote against the seats won

The national returns in [national.ts](../src/data/atlas/relations/national.ts) are hand-checked counts, keyed by election date, chamber and party. The vote columns cover parties or lists with corresponding seat records. A total outside the rows equals the source’s valid ballot count less the matched votes. This can include votes for unrepresented lists and for groups lacking a direct match. When a source gives only percentages, we show those without inferring counts. We never infer a party’s vote from its seat share. Dates and source links are attached to the relevant figures.

- [Australia](https://results.aec.gov.au/31496/Website/HouseStateFirstPrefsByParty-31496-NAT.htm) uses first preferences. The coalition combines the Liberal, Queensland LNP, National and NT Country Liberal rows to match the seat category. [Singapore](https://www.eld.gov.sg/press/2025/Media%20Release%20on%20Total%20Votes%20Cast%20for%20GE2025.pdf) adds the valid votes for each party across 32 contested divisions. Overseas ballots increase the turnout numerator by 9,329. The seat count also covers [five unopposed members](https://www.eld.gov.sg/finalresults2025.html).
- [Indonesia](https://www.kpu.go.id/dmdocument/1759822082Lembar%20Fakta%20KPU%20edisi%201%20OKE.pdf#page=5) gives separate presidential and legislative results. The IPU voter count equals the presidential valid votes on page 4. DPR turnout uses 151,793,293 valid plus 15,883,845 invalid legislative votes. [New Zealand](https://elections.nz/media-and-news/2026/2026-general-election-official-results) included informal and disallowed ballots in its turnout figure. The [December recount](https://www.electionresults.govt.nz/electionresults_2026/) separately increased the valid party total by 20.
- [Senegal](https://conseilconstitutionnel.sn/wp-content/uploads/2026/10/20E2024-Cc.pdf#page=2) combines seats from national lists and departments. [South Africa](https://results.elections.org.za/home/NPEPublicReports/1334/National%20Ballot/Results%20Report/National.pdf) shows the national ballot alongside the full chamber, which includes regional seats. [Mexico](https://repositoriodocumental.ine.mx/xmlui/bitstream/handle/123456789/176480/JGEex202409-02-ap-2-1.pdf#page=12) uses the district vote. The district count on page 5 exceeds the IPU voter total. The separate proportional count also differs. We show the IPU register in the discrepancy note and withhold the rate for that election.
- [Statistics Finland](https://pxdata.stat.fi/PXWeb/pxweb/en/StatFin/StatFin__evaa/13sx.px) supplies the electorate at home and abroad. Use table 13sx with 2023, both sexes, whole country and [13sw](https://pxdata.stat.fi/PXWeb/pxweb/en/StatFin/StatFin__evaa/13sw.px) for all parties. [Portugal](https://diariodarepublica.pt/dr/legislacao-consolidada/mapa-oficial/2025-924052233) retains two separate PSD-led lists. [Norway](https://www.ssb.no/valg/stortingsvalg/statistikk/stortingsvalet/) compares the 3,219,888 party votes in table 4 to all ballots including blanks and rejects in table 1.

The cross-national V-Dem variables for the largest vote-getters aggregate by the maximum in a year and group independents together. A party ranked first by seats may rank differently by votes. We do not attach those ranks to the IPU rows. The [CLEA archive](https://electiondataarchive.org/data-and-documentation/clea-lower-chamber-elections-archive/) would require a separately licensed, reproducible district aggregation. Its data are absent from this release.

### India

The [Election Commission of India’s 2024 Lok Sabha reports](https://data.gov.in/catalog/general-election-lok-sabha-2024-statistical-reports-data) are available for research. The [Government Open Data License – India](https://www.meity.gov.in/static/uploads/2024/02/Gazette-Notification_OpenDataLicense_13.02.2017.pdf#page=5) accompanies the catalogue. The commission’s index cards are statistical reports. It identifies the original statutory forms held by returning officers as final. No personal names or candidate demographics are included in this extract.

- [Report 33](https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/33-Constituency-Wise-Detailed-Result.pdf) supplies all contested seats. The importer checks general plus postal votes against each candidate total, every repeated constituency denominator against the other rows, and the sum of candidate votes against that constituency’s valid total. We keep “None of the above” outside the candidate denominator and include it in turnout. Separate independent candidates stay distinct in each contest. The national and state comparisons sum them after determining winners.
- [Report 20](https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/20-Performance-of-National-Parties.pdf) confirms 977,965,560 electors, 638,990,692 valid candidate votes and the six national parties’ totals. The [separate Surat report](https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/2A-Constituency-Data-Summery-Report-For-pc-Surat.pdf) adds a BJP seat without votes. Its 1,786,287 electors belong to the [full register](https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/35-National_level_elector_candidate_summary20241225123342.pdf) and are outside the 542-poll turnout base.
- [Mumbai North West](https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/33-Constituency-Wise-Detailed-Result.pdf#page=252) separates SHS and SHSUBT. [Kottayam](https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/33-Constituency-Wise-Detailed-Result.pdf#page=175) separates KEC from KEC(M). The [Kerala election office](https://www.ceo.kerala.gov.in/ceokerala/ceo-cms/uploads/newsupdates/ge2024-candidate-wise-results-20240606165121151554.pdf#page=5) confirms the former won. Parline lists the latter. We use commission seat and vote counts together. The 2024 state and constituency codes are independent of the earlier census and survey boundaries.

## Conflict, peace processes and intervention

- [Dated records in Lebanon](https://doomanalysis.com/societies/lebanon/?year=1996&actor=israel&event=177503#incidents) · The [UN report on Qana](https://digitallibrary.un.org/record/212595/files/S_1996_337-EN.pdf#page=1) and UCDP event ID 177503 refer to the same day and place. The event file records 102 civilian deaths, separate from nine civilian deaths in a second record in Nabatiye that day. Lebanon has 2,598 records for 1989–2025. Of 11,268 direct deaths, 2,422 are classified as civilians and 4,830 have unknown status.
- [Event register by country](https://doomanalysis.com/societies/conflict/?country=LBN&year=1996&eventMonth=4#incidents) · From [GED 26.1](https://ucdp.uu.se/downloads/ged/ged261-csv.zip), 416,612 mapped records reconcile by actor pair, first-level area and year across 2,153 place-years in 126 places. The world total includes 1,204 records under Yugoslavia, 90 under the Soviet Union, three under West Germany and 59 in area 666 with no assigned district. The mapped files omit those rows and contain no point coordinates or settlement descriptions. Five-year files load when the register opens.
- [UCDP date and aggregation rules](https://ucdp.uu.se/downloads/ged/ged261.pdf#page=25) · 30,488 mapped records are aggregates, 59,665 span several dates and 7,147 cross calendar months. We keep the original bounds and mark 5,070 records where they do not bracket the best estimate. The monthly chart includes a separate column for records crossing a month boundary. It uses no date midpoints. The source ID and the dates identify a row of the global file.

- [UCDP](https://ucdp.uu.se/downloads/) · CC BY 4.0. All 417,968 GED 26.1 events reconcile to 7,132 original Organized Violence country-years by type, low, best, high, identified civilians and unknown status. Country rankings use event locations. The source covers 1989–2025. The 2025 world estimate is 245,464 direct deaths. It includes events outside the matched places. Data from historical states stay outside current successor totals. The transformed map has 7,136 place-years because of exclusions and the geographic split below.
- Original UCDP unit 666 remains available as a combined total. The Gaza Strip and West Bank event districts form one display subset. The six other named districts form the Israeli display subset. Unallocated incidents remain in the source and world totals. No per-capita estimate uses these two subsets. Other rates use [World Bank population](https://data.worldbank.org/indicator/SP.POP.TOTL) for the same year, 2015–25. The published best count falls outside the summed low–high range for Armenia 2022, Eritrea 1998 and Russia 2024 and 2025. The data are preserved and flagged.
- [UCDP Dyadic 26.1](https://ucdp.uu.se/downloads/dyadic/ucdp-dyadic-261-csv.zip) has 3,518 active conflict pair-years, 3,480 indexed to one or more atlas places. Governments on the same side and those on opposing sides are counted separately. Secondary participation and conflict location are distinct. [UCDP External Support 18.1](https://ucdp.uu.se/downloads/extsup/ESD/ucdp-esd-ty-181.xlsx) contributes 8,192 active confirmed support records, 8,187 indexed. Alleged, inactive and substate records are excluded. For 40 conflicts between the summary field and flags, the detailed flags govern. [Peace Agreements 22.2](https://ucdp.uu.se/downloads/peace/ucdp-peace-agreements-222.xlsx) has 374 agreements, 371 indexed. An index entry can appear in more than one place.
- [Bell et al., PA-X 10](https://www.peaceagreements.org/downloads/), July 2026, 2,257 documents in 1990–2025. [Bell and Badanjak](https://doi.org/10.1177/0022343318819123) describe the coding. The app publishes aggregate counts under [CC BY-NC-SA 4.0 and PA-X conditions](https://www.peaceagreements.org/media/documents/Terms_of_Use.pdf), with direct links back to filtered PA-X results. It publishes no agreement texts or record-level database. Of 2,257 documents, 2,099 were multiparty agreements, 137 unilateral, 13 of unclear status and eight proposals used as a later basis. Ceasefire stage and a ceasefire provision are different counts, 483 and 1,038 respectively.
- We use the PA-X country or entity field, including tags such as Palestine and East Timor even where the ISO column is blank. Three documents refer only to entities outside the atlas. The resulting 2,717 place tags span 831 place-years across 106 places. A tag can concern a territory, a process predating independence or signatories of interstate agreements. Lebanon has nine documents in the interactive source and only eight ISO matches. Global figures count each document once.

## Country pairs

- [IMF IMTS](https://data.imf.org/en/datasets/IMF.STA:IMTS) · annual merchandise exports and imports in current US dollars. The app identifies the 69,496 counterpart-derived figures used only for missing reporter-years. Coverage spans 210 economies, 41,039 directed country pairs. [IMF statistical terms](https://www.imf.org/en/About/copyright-and-terms) apply. [UN DESA, Population Division · International Migrant Stock 2024](https://www.un.org/development/desa/pd/content/international-migrant-stock) covers eight observation dates from 1990 to 2024. The two directions are residents by origin on 1 July. Some countries use citizenship. Missing dates remain empty. Adapted from Table 1, © 2024 United Nations, [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).
- [UN General Assembly version 6](https://digitallibrary.un.org/record/4060887) · the import validates 954,382 original positions on 5,730 resolutions. After excluding predecessor aliases, 938,108 positions are mapped to 193 delegations. Comparable votes require yes or no on both sides. Abstention and no recorded vote are shown separately. No roll call appears for 1964. The partial year 2026 ends on 17 September. [UN data terms](https://digitallibrary.un.org/record/4060887/files/2026_10_15_votes_ga_1.md) require attribution and noncommercial use.
- [Moyer et al., Diplometrics 3](https://doi.org/10.7910/DVN/YM3UOO) · CC0. From 464,054 source rows, 441,589 map to 12,608 directed postings across 197 places. The 1,189 interruptions are separate from an unknown rank or missing row. Two governments can report different levels of representation. No composite diplomatic score is displayed.
- [World Bank Deep Trade Agreements, horizontal depth version 2](https://datacatalog.worldbank.org/search/dataset/0065624/content-of-deep-trade-agreements-version-2) · CC BY 4.0. The archive has 395 agreements, 385 with complete topic flags, across 5,767 unordered pairs. An observed pair-year requires both parties in that agreement that year. We excluded 216 undated records. The PTN instrument originally names Yugoslavia. The accession series retrospectively assigns those rows to Serbia. We withheld 510 such pair-years for 1973–2006 and retained a separately dated bilateral instrument in 2006. No extension beyond 2023 is inferred.
- [Leeds et al., ATOP 3.0](https://doi.org/10.7910/DVN/IUUPWR) · CC0. The 1946–2003 extract covers 386 agreements and 2,493 pairs. Each annual obligation runs in the source direction from A to B. The 223 asymmetric defence years across 16 pairs have regression checks in both directions. The original annual coding can reflect a signed protocol before entry into force. The 66 sourced agreement labels cover 84,568 of 89,237 agreement-pair-years. Others retain their IDs. The [newer ATOP revision](https://www.atopdata.org/data.html) has changed coverage. Reuse rights for that edition and COW were insufficient for this release.
- [Kinne, Defense Cooperation Agreement Dataset 1.0](https://doi.org/10.7910/DVN/DT3VTE) · CC0. The app uses 1,163 treaty-source agreements across 817 pairs and 146 places. It omits press-only reports, historical states, two contradictory country-code rows and five reversed dates. Three treaty registers name the federal Czechoslovak ministry for agreements previously assigned to Czechia. They are excluded. A missing entry date stays blank. Named treaties and acts in `official.ts` supplement the archives with explicit dates. The 61 selected records and regional ratifications cover 476 pairs. Together with NATO, EU and separately documented diplomatic acts, 1,021 pairs have at least one such entry. The selection cannot establish the absence of other commitments.
- [Giray, UN mission contributions](https://doi.org/10.7910/DVN/QS5R6Z) · CC0. Of 161,998 records we exclude 227 predecessor assignments, 8,543 outside peacekeeping and 997 outside [UN mission dates](https://research.un.org/en/docs/peacekeeping/pkodocs). The remaining observations include 152,208 positive and 23 zero contributions. Both partners must contribute to the same operation in the same month. Across 56 operations or grouped phases and 5,200 operation-months, 9,005 unordered pairs meet that condition between November 1990 and February 2020. The annual view covers only those observed months.
- Separate dated observations use the [31 August 2026 UN contribution report](https://monuc.unmissions.org/sites/default/files/2026-12/03-contributions_by_country_and_mission_-_missions_detailed_by_country_august_2026.pdf) and the [4 November 2026 UNIFIL roster](https://unifil.unmissions.org/en/unifil-troop-contributing-countries). No extrapolation fills the six-year gap. A later replication archive omits Germany, another merges mission identities after 2011, and [the UN data hub terms](https://psdata.un.org/legal/terms) restrict derivative use.

## Divides

[Who acts, and what divides them](https://doomanalysis.com/societies/divides/) has one page per country file. There were 58 files on 23 December 2026. Countries without one are grey on the map.

- A [file](../src/data/century/countries) names 16 to 27 organizations, 5 to 7 divides with their sides, dated precedents, triggers, restraints and rival states. [The format](../src/model/century/dossier.ts) defines every field, and [the brief](century/country-research.md) says how the files are researched.
- One agent writes the file. A second one opens the cited sources and lists what it could not confirm. The page shows that list. On 23 December 2026 only 3 of the 58 files had been through this second reading.
- Status, sizes, dates and precedents cite a source. How far a divide has gone, on six rungs from dormant to war, and its trend are Claude’s judgments. So are the numbers under “Judged by Claude”, which feed the century simulation and none of the published forecast.
- “Sporadic violence” covers everything from street clashes to killings by gangs, so 26 of 58 countries share it. Read the divide before comparing two countries.
- The rungs do not come from UCDP. The [Conflict page](https://doomanalysis.com/societies/conflict/) counts deaths by its own rules and may place a country differently.

## Institutions

- [WTO country profiles](https://www.wto.org/english/thewto_e/whatis_e/tif_e/org6_e.htm) and [status of legal instruments](https://www.wto.org/english/res_e/booksp_e/Status_of_Legal_Instruments_-_2026_version_-_9789287091208.pdf) cover 188 profiles including the EU. Accession talks, GATT membership, WTO membership and effective dates are separate. Membership was checked against the directory and [UN Treaty Collection](https://treaties.un.org/pages/showDetails.aspx?objid=08000002800ade6c). Bulgaria and Bolivia have conflicting dates. We display WTO dates and identify both records. For Tunisia the GATT notice and WTO profile agree on 19 August 1990. The historical table says 29 August. Zaire remains identified on the DR Congo record. Former Yugoslavia has no single successor in this table.
- The WTO register stops on 31 October 2026. Later Vanuatu and Angola deposits are linked separately. Three different source acceptance dates fall before the same legal threshold. We display effective dates. The EU instrument counts once on the timeline and is shown on each of 27 member profiles. A United Kingdom trade facilitation continuation is identified separately. Instruments can have schedules, phase-ins or exceptions. [WTO conditions](https://www.wto.org/english/info_e/copyrights_permissions_e.htm) apply. The atlas extracts dates and original source links. It reproduces no publication, text, legal schedule or source document.
- [IMF annual reports](https://www.imf.org/en/Publications/AREB) · Appendix IV. Every director’s constituency reconciles to the votes assigned in that report. Missing represented members remain outside those seats. In 2026, 188 represented members account for 4,991,063 out of 5,041,052 general votes. The 2021 footnote repeats the represented count while claiming 99.23%. We withhold the 2021 percentages. The 2017 report failed four reconciliations. [Article XII](https://www.imf.org/external/pubs/ft/aa/pdf/aa.pdf#page=44) sets out how directors vote. The map shows allocations, without inferring any policy position.
- [World Bank Finances One](https://financesone.worldbank.org/) · CC BY 4.0. The 2026 member rows reconcile to 2,918,202 IBRD votes, 25,723,866 IFC votes and 221,453 MIGA votes on 30 June. IDA member rows on 30 September sum to 33,296,189, two votes below the printed total. The app identifies that discrepancy. Historical IFC values cover fiscal 2010–25. Members’ percentages were checked against the denominators within rounding tolerance.
- [AIIB membership](https://www.aiib.org/en/about-aiib/governance/members-of-bank/index.html), 3 December 2026, reports 1,136,676 votes among 106 members. The 1,292 Cook Islands votes remain in the denominator. Prospective members have no votes. [AIIB terms](https://www.aiib.org/en/general/disclaimer/index.html) specify Creative Commons without a version. The app identifies the source.

## Lebanon

- [UNHCR Refugee Population Statistics Database](https://api.unhcr.org/population/v1/population/?yearFrom=1975&yearTo=2025&coa=LBN&coo=SYR&cf_type=ISO&limit=100) · The 29 year-end records for Syrians in Lebanon reconcile with the bilateral table, including 124 in 2011. The mid-2026 total has a separate definition. Of ten [Lebanon-origin records in Lebanon](https://api.unhcr.org/population/v1/population/?yearFrom=1975&yearTo=2025&coa=LBN&coo=LBN&cf_type=ISO&limit=100), four give positive internal displacement counts. The six remaining rows record another population with a zero in the displacement field. Other years have no row. Adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and [UNHCR terms](https://www.unhcr.org/what-we-do/data-and-publications/data-and-statistics/terms-use-datasets).

- [The France–Lebanon record](https://doomanalysis.com/societies/relations/?country=FRA&partner=LBN&year=1984) links to the same dates in the study. For 18 foreign governments in the [UCDP actor file](https://ucdp.uu.se/downloads/actor/ucdp-actor-261-csv.zip) and [Qatar’s role at Doha](https://digitallibrary.un.org/record/639813/files/S_2008_654-EN.pdf#page=2), 100 country-years have an entry as a named participant. [France in 2020](https://doomanalysis.com/societies/relations/?country=FRA&partner=LBN&year=2020) links to the [two conferences with the UN](https://doomanalysis.com/societies/lebanon/?year=2020&actor=france#history). The [December statement](https://www.elysee.fr/emmanuel-macron/2020/12/02/communique-conclusions-des-co-presidences-france-et-nations-unies-a-loccasion-de-la-conference-de-soutien-a-la-population-libanaise) called for a new government. The counterpart can be a third party. No country stands in for a party, armed group or community. Coalition 6866 identifies HTS with Saraya Ahl al-Sham in GED. Provider 4185 is an ESD identifier. Each of the 78 support entries links to its own year and source ID. Records concerning southern Lebanon sit under Israel in the external support archive.

- The study has eight periods spanning 1975–2026. It matches 43 UCDP actor IDs within 80 selectable identities. Aliases, mergers and parties sharing names are recorded explicitly. Separate evidence covers government, electoral collaboration, support and fighting. Four disagreements preserve competing accounts with links. In particular UCDP marks the 2006 support claim in record 8638 as confirmed. [ICG briefing 45, note 24](https://fln.dk/media/0k3nq141/soma213.pdf#page=7) questions it. The HTS name in a 2014 support row is retrospective. The merger occurred in January 2017. A filter retains documented dates and intervening gaps.
- [The FPM and Hezbollah](https://doomanalysis.com/societies/lebanon/?year=2006&actor=fpm#history) concluded a [memorandum on 6 February 2006](https://www.peaceagreements.org/agreements/1262/). The [text, § 10](https://www.peaceagreements.org/media/documents/ag1262_56d828a8a7df9.pdf#page=5) names Michel Aoun and Hassan Nasrallah. In [Doha](https://doomanalysis.com/societies/lebanon/?year=2008&actor=dialogue#history), [PA-X 729](https://www.peaceagreements.org/agreements/729/) identifies seven organizational parties on 21 May. [UN S/2008/654, paragraphs 40–41](https://digitallibrary.un.org/record/639813/files/S_2008_654-EN.pdf#page=7) names 14 people who took part in the signing and the 16 September talks. Their offices and stated roles remain distinct from that organizational list. No bilateral alliance or cabinet post follows from attendance. The [30-post formula](https://digitallibrary.un.org/record/636377/files/S_2008_578-EN.pdf#page=3) and [11 July decree](https://digitallibrary.un.org/record/639813/files/S_2008_654-EN.pdf#page=11) have separate entries. Selected PA-X roles retain the University of Edinburgh credit and non-commercial share-alike terms above.
- [Hariri’s unity cabinet](https://doomanalysis.com/societies/lebanon/?year=2019&actor=hariri#history) formed on [31 January 2019](https://digitallibrary.un.org/record/3796985/files/S_2019_237-EN.pdf#page=9). Of the [six parties identified by EU observers](https://www.eeas.europa.eu/sites/default/files/documents/EU%20EOM%20Lebanon%202022%20Final%20report%20English.pdf#page=10), three backed [Hassan Diab’s nomination](https://doomanalysis.com/societies/lebanon/?year=2019&actor=hassan#history) in December and three announced they would join the opposition. [UN S/2020/329, paragraphs 6–8](https://digitallibrary.un.org/record/3859643/files/S_2020_329-EN.pdf#page=2) distinguishes the 69 MPs who backed Diab in consultations from the 63 who voted for his government in February. No inference about individual switchers is possible. The 2019–21 views show the 2018 election below the chronology.
- Among seven dated confidence votes, two tallies differ by source. In [February 2019 Parliament](https://lp.gov.lb/ContentRecordDetails?Id=29128) reports 110 votes for and the [UN](https://digitallibrary.un.org/record/3796985/files/S_2019_237-EN.pdf#page=10) gives 111. In [September 2021 Parliament](https://lp.gov.lb/ContentRecordDetails?Id=30993) reports 80 for Mikati while the [UN](https://digitallibrary.un.org/record/3949314/files/S_2021_953-EN.pdf#page=8) records 85. Both give 15 against. For [Salam’s cabinet](https://doomanalysis.com/societies/lebanon/?year=2026&actor=cabinet#history) the chamber reports 95 for, 12 against and four abstentions in [February 2025](https://lp.gov.lb/ContentRecordDetails?Id=34041), then 68, 12 and two in [September 2026](https://lp.gov.lb/ContentRecordDetails?Id=36998). The vote totals differ, so the change in votes for does not measure defections.
- [Lebanon’s constitution](https://lp.gov.lb/backoffice/uploads/files/Lebanese%20%20Constitution-%20En.pdf#page=7) and the [Taif agreement](https://peacemaker.un.org/en/node/9412) cover institutional rules. From [Noah Dasanaike, SAGE](https://doi.org/10.7910/DVN/YGJR1L), CC0, we aggregate 132,510 poll-by-list rows into 77 lists in 2018 and 103 in 2022. [CDR and OCHA boundaries v01](https://data.humdata.org/dataset/cod-ab-lbn), [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/), were grouped and simplified to show 15 districts. Two ambiguous cadastral units remain unassigned. Overseas ballots count in the electoral totals.
- The [2018 EU observation report](https://www.eeas.europa.eu/sites/default/files/final_report_eu_eom_lebanon_2018_english_17_july_2018.pdf#page=76) and [2022 report](https://www.eeas.europa.eu/sites/default/files/documents/EU%20EOM%20Lebanon%202022%20Final%20report%20English.pdf#page=71) support 128 seats in each election. Each district’s list votes reconcile after removing invalid and blank ballots. In 2022 the district registers sum to 3,967,507. The annex prints 3,697,507 and 41.04%. We use the revised 49.19% in the main report. IPU’s 1,893,983 includes 19,308 blank ballots. The list shares use 1,874,675 votes. The Bekaa 3 nine-seat list has 154,358 votes in the polling returns and 143,358 in the annex. Only the polling total reconciles. Two malformed South 1 counts leave their sponsor labels blank.
- Resident estimates, citizen affiliation, registrations, displacement and electoral quotas have different bases. The [UNHCR](https://www.unhcr.org/refugee-statistics/methodology/) series for Syrians in Lebanon broadens its definition in June 2026. The change from 532,357 to 889,625 cannot be read as an influx. UNRWA’s mobile verification is a separate count. The comparison with Switzerland uses official multilingualism and constitutional records alongside the same UCDP measurement period.

## Switzerland

- [Swiss Federal Statistical Office, canton results](https://www.pxweb.bfs.admin.ch/pxweb/de/px-x-1703030000_100/px-x-1703030000_100/px-x-1703030000_100.px/) · 703 yes or no proposals from 1866 to June 2026. Six more provisional proposals come from the public FSO returns of [27 September](https://ogd-static.voteinfo-app.ch/v1/ogd/sd-t-17-02-20260927-eidgAbstimmung.json) and [29 November](https://ogd-static.voteinfo-app.ch/v1/ogd/sd-t-17-02-20261129-eidgAbstimmung.json). We excluded the 1848 constitution, four tie-break questions and the five future votes in the source. Every retained national count equals the sum of its canton results. Early turnout counts are incomplete and six national ballot totals are below valid votes. We show turnout starting in 1910. [© FSO 2026, reuse with source](https://www.bfs.admin.ch/fr/utilisation-commerciale).
- [Swissvotes](https://swissvotes.ch/page/dataset) · Année Politique Suisse, University of Bern, 30 November 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data identify the rules and final outcomes, parliamentary tallies and positions of named parties and associations. Of 485 double-majority proposals, ten won the popular majority alone and four the cantonal majority alone. One of the latter was [annulled by the Federal Supreme Court in April 2019](https://www.bger.ch/files/live/sites/tfl/files/pdf/de/archive/1C_315_2018_yyyy_mm_dd_T_d_13_11_34.pdf#page=1). Swissvotes and FSO differ on 103 national absolute counts. The page shows the FSO count and the alternate total. Three provisional percentages also differ.
- [Article 142](https://www.parlament.ch/centers/documents/en/20240301_BV-en.pdf#page=56) grants half votes to six cantons. The [2014 immigration initiative](https://doomanalysis.com/societies/politics/?country=CHE&proposal=5800#swiss) won in 17 cantons, or 12 full and five half votes. The [2020 responsible business initiative](https://doomanalysis.com/societies/politics/?country=CHE&proposal=6360#swiss) had a national majority but only 8½ of 23 canton votes. Cantons are drawn on the shared, simplified [GHS-SPAS R2026 outlines](https://data.jrc.ec.europa.eu/dataset/37cd23da-4a31-44c4-b574-512fea196d34), Montgomery et al., EC Joint Research Centre, CC BY 4.0. Before 1979 the table and map show no separate Jura observation.
- In [24 paired votes before 1987](https://www.bk.admin.ch/dam/fr/sd-web/jwMup4ZmySzY/1987-04-05_explications_du_conseil_federal.pdf#page=16) the legal denominator includes valid ballot papers on which the separate question has no answer. We use that base. Swissvotes canton codes for Neuchâtel in 1938 and Graubünden in 1982 record a yes vote despite less than 50% on this base. Both readings yield the same national decision. Every displayed ballot result matches Swissvotes. Agreement between organizations uses only simultaneous, explicit yes or no positions from 1971 onwards. The Centre has no joint observations with its predecessors CVP and BDP.
- [National Council vote shares](https://www.pxweb.bfs.admin.ch/pxweb/de/px-x-1702020000_104/px-x-1702020000_104/px-x-1702020000_104.px/) account for different numbers of votes on each ballot. We use the FSO percentages. [Seats and women elected](https://www.pxweb.bfs.admin.ch/pxweb/de/px-x-1702020000_103/px-x-1702020000_103/px-x-1702020000_103.px/) reconcile by party and canton in all 14 elections, retaining Liberal lists separately in the cantons and combining them nationally with FDP after the 2009 merger. Nine list entries with seats have no reported party vote.
- [Federal Chancellery registry](https://www.admin.ch/en/all-federal-councilors) · the full roster assigns one party to each officeholder and records the election date. We use only 1 January after each parliament election. All 14 snapshots have seven ministers and reconcile to the [Federal Council’s dated party composition](https://www.bk.admin.ch/dam/en/sd-web/jbupsaI8QYZy/der_bund_kurz_erklaert_2020.pdf#page=43). Samuel Schmid and Eveline Widmer-Schlumpf moved from SVP to BDP later in 2008. Viola Amherd was in the CVP before formation of the Centre. [Marco Chiesa was elected in December 2026 for a 2027 start](https://www.admin.ch/en/federal-council-elections-9-december-2026).

## Most useful missing sources

A current, reusable, directional treaty archive with ratification and termination dates would extend the 2003 ATOP ceiling and reduce manual case selection. For representation, comparable party and coalition returns are still missing for many places outside the 73-country PPEG archive. A confirmed release of recent UN peacekeeping mission-month data with clear derivative rights would materially extend the contribution timeline.

## Coverage computed from the released files

Each table gives the first and last observed years in the extract. These endpoints do not imply continuous coverage. Places counts include every matched atlas code at least once. The last-year column counts only codes observed in that year. A row’s records can include several records for one place and year where the unit permits it.

<!-- scripts/relations/coverage.ts -->

### Election returns

One complete or partial return per full renewal of the lower or sole chamber. Counts use the election year. The map uses the last such election in a five-year window even when a particular cell is missing.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Voter turnout](https://doomanalysis.com/societies/politics/?measure=turnout) | 2003 | 2026 | 162 | 28 | 395 |
| [Voters](https://doomanalysis.com/societies/politics/?measure=voters) | 2003 | 2026 | 162 | 28 | 396 |
| [Registered voters](https://doomanalysis.com/societies/politics/?measure=registered) | 2003 | 2026 | 178 | 30 | 447 |
| [Women elected](https://doomanalysis.com/societies/politics/?measure=women) | 1994 | 2026 | 192 | 41 | 571 |
| [Women elected · number](https://doomanalysis.com/societies/politics/?measure=womenCount) | 1994 | 2026 | 192 | 42 | 572 |
| [Seats at stake](https://doomanalysis.com/societies/politics/?measure=seats) | 1994 | 2026 | 192 | 44 | 581 |
| [Largest group’s seat share](https://doomanalysis.com/societies/politics/?measure=largest) | 2003 | 2026 | 165 | 35 | 459 |
| [Parties winning seats](https://doomanalysis.com/societies/politics/?measure=winning) | 2011 | 2026 | 167 | 19 | 428 |
| [Parties in government](https://doomanalysis.com/societies/politics/?measure=governing) | 2013 | 2026 | 141 | 14 | 306 |
| [Parties with official vote shares](https://doomanalysis.com/societies/politics/?country=SGP#ballot) | 2023 | 2026 | 23 | 4 | 245 |

2022–26 window · 180 latest renewals, 109 with turnout, 174 with women’s seat share, 138 with a complete party breakdown, 23 with directly matched vote shares. The final row counts party or bloc results. Each vote denominator includes all valid votes for that ballot.

### Party archives

One election or cabinet start per date and source identifier. A change to the cabinet can occur without a new election.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [ParlGov · cabinets](https://doomanalysis.com/societies/politics/?country=CHE#cabinets) | 1946 | 2023 | 37 | 8 | 1,198 |
| [ParlGov · elections](https://doomanalysis.com/societies/politics/?country=CHE#earlier) | 1946 | 2023 | 37 | 5 | 637 |
| [V-Party · elections](https://doomanalysis.com/societies/politics/?country=CHE#earlier) | 1946 | 2019 | 172 | 44 | 2,442 |
| [PPEG · elections](https://doomanalysis.com/societies/politics/?country=IND#coalitions) | 1942 | 2025 | 73 | 12 | 1,100 |
| [PPEG · verified absolute vote returns](https://doomanalysis.com/societies/politics/?country=DEU#coalitions) | 1942 | 2025 | 69 | 8 | 755 |
| [PPEG · elections matched by date to IPU](https://doomanalysis.com/societies/politics/?country=CHE#coalitions) | 2013 | 2025 | 73 | 11 | 221 |
| [PPEG · cabinet starts](https://doomanalysis.com/societies/politics/?country=FRA#coalitions) | 1943 | 2025 | 73 | 27 | 2,044 |
| [PPEG · minister allocations](https://doomanalysis.com/societies/politics/?country=IND#coalitions) | 1943 | 2025 | 55 | 21 | 1,565 |
| [PPEG · government seat total](https://doomanalysis.com/societies/politics/?country=DNK#coalitions) | 1943 | 2025 | 55 | 21 | 1,581 |
| [PPEG · cabinets with recorded outside support](https://doomanalysis.com/societies/politics/?country=SWE&cabinet=2022-10-18&caucus=SE25#coalitions) | 1945 | 2025 | 42 | 2 | 106 |

### Representation · lower or sole chamber

One chamber per 1 January. December 2026 is separate. Age profiles count dated IPU records including revisions. The last row counts office reports by year, portfolio, sex and age band, including explicit vacancies and zeros.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [MPs aged 45 or under · representation ratio](https://doomanalysis.com/societies/politics/?measure=youngRatio) | 2021 | 2026 | 174 | 149 | 820 |
| [MPs aged 40 or under · representation ratio](https://doomanalysis.com/societies/politics/?measure=earlyRatio) | 2026 | 2026 | 149 | 149 | 149 |
| [Women in parliament · representation ratio](https://doomanalysis.com/societies/politics/?measure=womenRatio) | 2021 | 2026 | 190 | 183 | 1,080 |
| [MPs aged 45 or under · share](https://doomanalysis.com/societies/politics/?measure=youngShare) | 2021 | 2026 | 175 | 149 | 841 |
| [MPs aged 40 or under · share](https://doomanalysis.com/societies/politics/?measure=earlyShare) | 2026 | 2026 | 149 | 149 | 149 |
| [Women in office · share](https://doomanalysis.com/societies/politics/?measure=womenShare) | 2021 | 2026 | 190 | 184 | 1,116 |
| [MPs aged 45 or under · count](https://doomanalysis.com/societies/politics/?measure=youngCount) | 2021 | 2026 | 175 | 149 | 842 |
| [MPs aged 40 or under · count](https://doomanalysis.com/societies/politics/?measure=earlyCount) | 2026 | 2026 | 149 | 149 | 149 |
| [Women in office · count](https://doomanalysis.com/societies/politics/?measure=womenServingCount) | 2021 | 2026 | 190 | 184 | 1,116 |
| [Minimum age to join parliament](https://doomanalysis.com/societies/politics/?measure=standAge) | 2021 | 2026 | 191 | 185 | 1,126 |
| [Minimum age to vote](https://doomanalysis.com/societies/politics/?measure=voteAge) | 2021 | 2026 | 187 | 181 | 1,101 |
| [Age by sex · effective profiles](https://doomanalysis.com/societies/politics/?country=GBR&measure=youngRatio#composition) | 2003 | 2026 | 182 | 27 | 546 |
| [Speakers and committee chairs](https://doomanalysis.com/societies/politics/?country=FRA&measure=youngRatio#leadership) | 2021 | 2026 | 192 | 186 | 5,953 |

### Representation · upper chamber

One chamber per 1 January. December 2026 is separate. Age profiles count dated IPU records including revisions. The last row counts office reports by year, portfolio, sex and age band, including explicit vacancies and zeros.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [MPs aged 45 or under · representation ratio](https://doomanalysis.com/societies/politics/?measure=youngRatio&house=upper) | 2021 | 2026 | 70 | 61 | 317 |
| [MPs aged 40 or under · representation ratio](https://doomanalysis.com/societies/politics/?measure=earlyRatio&house=upper) | 2026 | 2026 | 61 | 61 | 61 |
| [Women in parliament · representation ratio](https://doomanalysis.com/societies/politics/?measure=womenRatio&house=upper) | 2021 | 2026 | 81 | 77 | 446 |
| [MPs aged 45 or under · share](https://doomanalysis.com/societies/politics/?measure=youngShare&house=upper) | 2021 | 2026 | 71 | 62 | 328 |
| [MPs aged 40 or under · share](https://doomanalysis.com/societies/politics/?measure=earlyShare&house=upper) | 2026 | 2026 | 62 | 62 | 62 |
| [Women in office · share](https://doomanalysis.com/societies/politics/?measure=womenShare&house=upper) | 2021 | 2026 | 84 | 80 | 473 |
| [MPs aged 45 or under · count](https://doomanalysis.com/societies/politics/?measure=youngCount&house=upper) | 2021 | 2026 | 71 | 62 | 327 |
| [MPs aged 40 or under · count](https://doomanalysis.com/societies/politics/?measure=earlyCount&house=upper) | 2026 | 2026 | 62 | 62 | 62 |
| [Women in office · count](https://doomanalysis.com/societies/politics/?measure=womenServingCount&house=upper) | 2021 | 2026 | 84 | 80 | 473 |
| [Minimum age to join parliament](https://doomanalysis.com/societies/politics/?measure=standAge&house=upper) | 2021 | 2026 | 81 | 78 | 459 |
| [Minimum age to vote](https://doomanalysis.com/societies/politics/?measure=voteAge&house=upper) | 2021 | 2026 | 33 | 31 | 185 |
| [Age by sex · effective profiles](https://doomanalysis.com/societies/politics/?country=GBR&measure=youngRatio&house=upper#composition) | 2006 | 2026 | 76 | 6 | 222 |
| [Speakers and committee chairs](https://doomanalysis.com/societies/politics/?country=FRA&measure=youngRatio&house=upper#leadership) | 2021 | 2026 | 84 | 80 | 2,218 |

### Reported confidence and participation

One OECD estimate per place and survey wave. Both components are required for a difference. Wave labels can differ from fieldwork dates.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Trust in national government](https://doomanalysis.com/societies/politics/?measure=government) | 2021 | 2025 | 39 | 38 | 88 |
| [Trust in parliament](https://doomanalysis.com/societies/politics/?measure=parliament) | 2021 | 2025 | 39 | 38 | 89 |
| [Trust in local government](https://doomanalysis.com/societies/politics/?measure=local) | 2021 | 2025 | 39 | 38 | 89 |
| [Trust in courts and legal system](https://doomanalysis.com/societies/politics/?measure=justice) | 2021 | 2025 | 39 | 38 | 88 |
| [Trust in civil service](https://doomanalysis.com/societies/politics/?measure=service) | 2021 | 2025 | 39 | 38 | 90 |
| [Having a say in government](https://doomanalysis.com/societies/politics/?measure=voice) | 2021 | 2025 | 39 | 38 | 89 |
| [Confidence in participating](https://doomanalysis.com/societies/politics/?measure=confidence) | 2021 | 2025 | 39 | 38 | 89 |
| [Policy responds to a majority](https://doomanalysis.com/societies/politics/?measure=responsive) | 2021 | 2023 | 32 | 30 | 49 |
| [Legitimate use of personal data](https://doomanalysis.com/societies/politics/?measure=data) | 2021 | 2025 | 39 | 38 | 88 |
| [Trust in the police](https://doomanalysis.com/societies/politics/?measure=policeTrust) | 2021 | 2025 | 39 | 38 | 89 |
| [Trust in political parties](https://doomanalysis.com/societies/politics/?measure=partiesTrust) | 2021 | 2025 | 39 | 38 | 87 |
| [Trust gap · political voice](https://doomanalysis.com/societies/politics/?measure=voiceGap) | 2021 | 2025 | 39 | 38 | 88 |
| [Trust gap · party alignment](https://doomanalysis.com/societies/politics/?measure=voteGap) | 2023 | 2025 | 38 | 37 | 66 |
| [Trust gap · confidence in taking part](https://doomanalysis.com/societies/politics/?measure=agencyGap) | 2023 | 2025 | 39 | 38 | 68 |
| [Trust gap · household finances](https://doomanalysis.com/societies/politics/?measure=incomeGap) | 2023 | 2025 | 39 | 38 | 68 |
| [Trust gap · perceived discrimination](https://doomanalysis.com/societies/politics/?measure=groupGap) | 2025 | 2025 | 37 | 37 | 37 |
| [Trust gap · gender](https://doomanalysis.com/societies/politics/?measure=sexGap) | 2021 | 2025 | 39 | 38 | 88 |
| [Trust gap · age · government](https://doomanalysis.com/societies/politics/?measure=youthGap) | 2021 | 2023 | 32 | 30 | 49 |
| [Trust gap · age · parliament](https://doomanalysis.com/societies/politics/?measure=houseGap) | 2025 | 2025 | 38 | 38 | 38 |
| [Voted in an election](https://doomanalysis.com/societies/politics/?measure=vote) | 2025 | 2025 | 38 | 38 | 38 |
| [Voted locally](https://doomanalysis.com/societies/politics/?measure=localVote) | 2023 | 2023 | 29 | 29 | 29 |
| [Voted in a referendum](https://doomanalysis.com/societies/politics/?measure=referendum) | 2025 | 2025 | 33 | 33 | 33 |
| [Created or signed a petition](https://doomanalysis.com/societies/politics/?measure=petitions) | 2023 | 2025 | 39 | 38 | 68 |
| [Contacted a politician or government](https://doomanalysis.com/societies/politics/?measure=contact) | 2023 | 2025 | 39 | 38 | 68 |
| [Political boycott](https://doomanalysis.com/societies/politics/?measure=consumer) | 2023 | 2025 | 39 | 38 | 68 |
| [Shared political content online](https://doomanalysis.com/societies/politics/?measure=social) | 2023 | 2025 | 39 | 38 | 68 |
| [Attended a union or party meeting](https://doomanalysis.com/societies/politics/?measure=meeting) | 2023 | 2023 | 30 | 30 | 30 |
| [Joined a public consultation](https://doomanalysis.com/societies/politics/?measure=consult) | 2023 | 2023 | 30 | 30 | 30 |
| [Joined a street protest](https://doomanalysis.com/societies/politics/?measure=demonstrate) | 2023 | 2023 | 30 | 30 | 30 |
| [Volunteered for a social or environmental cause](https://doomanalysis.com/societies/politics/?measure=volunteer) | 2023 | 2023 | 30 | 30 | 30 |
| [Ran for or held office](https://doomanalysis.com/societies/politics/?measure=run) | 2023 | 2023 | 30 | 30 | 30 |

### EVS and WVS

One response distribution per country and study, dated to the end of fieldwork. Two studies can cover the same country. Great Britain and Northern Ireland appear separately in the app and are excluded from these national counts.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Most people can be trusted](https://doomanalysis.com/societies/politics/?measure=people) | 2017 | 2023 | 90 | 1 | 99 |
| [Trust in family](https://doomanalysis.com/societies/politics/?measure=family) | 2017 | 2023 | 90 | 1 | 99 |
| [Trust in people known personally](https://doomanalysis.com/societies/politics/?measure=known) | 2017 | 2023 | 90 | 1 | 99 |
| [Trust in neighbours](https://doomanalysis.com/societies/politics/?measure=neighbours) | 2017 | 2023 | 90 | 1 | 99 |
| [Trust at a first meeting](https://doomanalysis.com/societies/politics/?measure=strangers) | 2017 | 2023 | 90 | 1 | 99 |
| [Trust in people of another religion](https://doomanalysis.com/societies/politics/?measure=religion) | 2017 | 2023 | 90 | 1 | 99 |
| [Trust in people of another nationality](https://doomanalysis.com/societies/politics/?measure=nationality) | 2017 | 2023 | 90 | 1 | 99 |
| [Party membership](https://doomanalysis.com/societies/politics/?measure=members) | 2017 | 2023 | 90 | 1 | 99 |
| [Union membership](https://doomanalysis.com/societies/politics/?measure=unions) | 2017 | 2023 | 90 | 1 | 99 |
| [Professional associations](https://doomanalysis.com/societies/politics/?measure=associations) | 2017 | 2023 | 90 | 1 | 99 |
| [Religious organisations](https://doomanalysis.com/societies/politics/?measure=congregations) | 2017 | 2023 | 90 | 1 | 99 |
| [Education and cultural groups](https://doomanalysis.com/societies/politics/?measure=culture) | 2017 | 2023 | 90 | 1 | 99 |
| [Sports and recreation clubs](https://doomanalysis.com/societies/politics/?measure=clubs) | 2017 | 2023 | 90 | 1 | 99 |
| [Environmental groups](https://doomanalysis.com/societies/politics/?measure=conservation) | 2017 | 2023 | 90 | 1 | 99 |
| [Interest in politics](https://doomanalysis.com/societies/politics/?measure=interest) | 2017 | 2023 | 90 | 1 | 99 |
| [Signed a petition](https://doomanalysis.com/societies/politics/?measure=petition) | 2017 | 2023 | 90 | 1 | 99 |
| [Attended a demonstration](https://doomanalysis.com/societies/politics/?measure=protest) | 2017 | 2023 | 90 | 1 | 99 |
| [Joined a boycott](https://doomanalysis.com/societies/politics/?measure=boycott) | 2017 | 2023 | 90 | 1 | 99 |
| [Joined an unofficial strike](https://doomanalysis.com/societies/politics/?measure=strike) | 2017 | 2023 | 90 | 1 | 99 |
| [Confidence in parties](https://doomanalysis.com/societies/politics/?measure=parties) | 2017 | 2023 | 90 | 1 | 99 |
| [Confidence in parliament](https://doomanalysis.com/societies/politics/?measure=chamber) | 2017 | 2023 | 90 | 1 | 99 |
| [Confidence in government](https://doomanalysis.com/societies/politics/?measure=executive) | 2017 | 2023 | 89 | 1 | 98 |
| [Confidence in the police](https://doomanalysis.com/societies/politics/?measure=police) | 2017 | 2023 | 89 | 1 | 98 |
| [Confidence in courts](https://doomanalysis.com/societies/politics/?measure=judiciary) | 2017 | 2023 | 89 | 1 | 98 |
| [Democratic government](https://doomanalysis.com/societies/politics/?measure=democracy) | 2017 | 2023 | 90 | 1 | 99 |
| [Rule by experts](https://doomanalysis.com/societies/politics/?measure=experts) | 2017 | 2023 | 90 | 1 | 99 |
| [Leader free to bypass parliament and elections](https://doomanalysis.com/societies/politics/?measure=strongman) | 2017 | 2023 | 90 | 1 | 99 |
| [Military rule](https://doomanalysis.com/societies/politics/?measure=military) | 2017 | 2023 | 88 | 1 | 97 |
| [Preference for male leaders](https://doomanalysis.com/societies/politics/?measure=leadership) | 2017 | 2023 | 90 | 1 | 99 |

### EU-SILC

One national estimate per survey year, using the age table’s total for people aged 16+. Estimates by age, sex, income, dependent children and locality are additional.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Trust in other people](https://doomanalysis.com/societies/politics/?measure=socialTrust) | 2013 | 2025 | 37 | 31 | 235 |
| [Someone to ask for help](https://doomanalysis.com/societies/politics/?measure=support) | 2013 | 2022 | 37 | 33 | 105 |
| [Feeling left out of society](https://doomanalysis.com/societies/politics/?measure=leftOut) | 2022 | 2022 | 32 | 32 | 32 |
| [Volunteering through organisations](https://doomanalysis.com/societies/politics/?measure=formal) | 2015 | 2022 | 36 | 32 | 66 |
| [Informal volunteering](https://doomanalysis.com/societies/politics/?measure=informal) | 2015 | 2022 | 36 | 31 | 65 |
| [Civic action beyond voting](https://doomanalysis.com/societies/politics/?measure=citizenship) | 2015 | 2022 | 35 | 30 | 64 |

### Expert assessments

One V-Dem national estimate per year. The West Bank and Gaza Strip have separate charts outside this national count.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Political polarization](https://doomanalysis.com/societies/politics/?measure=polarization) | 1946 | 2025 | 175 | 172 | 12,509 |
| [Electoral democracy](https://doomanalysis.com/societies/politics/?measure=elections) | 1946 | 2025 | 175 | 175 | 12,612 |
| [Clean elections](https://doomanalysis.com/societies/politics/?measure=integrity) | 1946 | 2025 | 175 | 175 | 12,613 |
| [Judicial limits on government](https://doomanalysis.com/societies/politics/?measure=courts) | 1946 | 2025 | 175 | 175 | 12,504 |
| [Legislative oversight](https://doomanalysis.com/societies/politics/?measure=legislature) | 1946 | 2025 | 175 | 169 | 11,856 |
| [Freedom of expression](https://doomanalysis.com/societies/politics/?measure=expression) | 1946 | 2025 | 175 | 175 | 12,613 |
| [Freedom of association](https://doomanalysis.com/societies/politics/?measure=association) | 1946 | 2025 | 175 | 175 | 12,613 |
| [Rule of law](https://doomanalysis.com/societies/politics/?measure=law) | 1946 | 2025 | 175 | 175 | 12,583 |
| [Political corruption](https://doomanalysis.com/societies/politics/?measure=corruption) | 1946 | 2025 | 175 | 175 | 12,499 |
| [Equal access to power](https://doomanalysis.com/societies/politics/?measure=access) | 1946 | 2025 | 175 | 175 | 12,613 |
| [Women’s political empowerment](https://doomanalysis.com/societies/politics/?measure=gender) | 1946 | 2025 | 175 | 175 | 12,309 |
| [Civil liberties](https://doomanalysis.com/societies/politics/?measure=liberties) | 1946 | 2025 | 175 | 175 | 12,613 |

### Organized violence

One UCDP event-location estimate per place and year in the coverage window, including recorded zeros. The rate requires a population denominator for the same geography and year.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [All direct deaths](https://doomanalysis.com/societies/conflict/?measure=deaths) | 1989 | 2025 | 197 | 197 | 7,136 |
| [Deaths per 100,000](https://doomanalysis.com/societies/conflict/?measure=rate) | 2015 | 2025 | 193 | 193 | 2,123 |
| [State-based fighting](https://doomanalysis.com/societies/conflict/?measure=state) | 1989 | 2025 | 197 | 197 | 7,136 |
| [Between non-state groups](https://doomanalysis.com/societies/conflict/?measure=nonstate) | 1989 | 2025 | 197 | 197 | 7,136 |
| [Attacks on civilians](https://doomanalysis.com/societies/conflict/?measure=target) | 1989 | 2025 | 197 | 197 | 7,136 |
| [Identified civilian deaths](https://doomanalysis.com/societies/conflict/?measure=civil) | 1989 | 2025 | 197 | 197 | 7,136 |
| [Victim status unknown](https://doomanalysis.com/societies/conflict/?measure=unknown) | 1989 | 2025 | 197 | 197 | 7,136 |

### Actors and decisions

One record per place linked to a source observation. The same conflict, external intervention or agreement can involve several places.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [UCDP · state conflict pairs](https://doomanalysis.com/societies/conflict/?country=LBN#records) | 1946 | 2025 | 164 | 85 | 8,471 |
| [UCDP · external support](https://doomanalysis.com/societies/conflict/?country=LBN#records) | 1975 | 2017 | 160 | 110 | 15,581 |
| [UCDP · peace agreements](https://doomanalysis.com/societies/conflict/?country=LBN#records) | 1975 | 2021 | 62 | 3 | 410 |

### PA-X peace processes

One document per tagged place with that provision, stage or status. A document can have several tags and several provisions. Here the last year is the last year with a positive count.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [All PA-X documents](https://doomanalysis.com/societies/conflict/?measure=peace) | 1990 | 2025 | 106 | 21 | 2,717 |
| [Multiparty assent](https://doomanalysis.com/societies/conflict/?measure=multiparty) | 1990 | 2025 | 104 | 20 | 2,531 |
| [Unilateral documents](https://doomanalysis.com/societies/conflict/?measure=unilateral) | 1990 | 2025 | 50 | 1 | 161 |
| [Uncertain assent](https://doomanalysis.com/societies/conflict/?measure=unclear) | 1992 | 2024 | 10 | 1 | 15 |
| [Later basis for agreement](https://doomanalysis.com/societies/conflict/?measure=subsequent) | 1992 | 2015 | 8 | 1 | 10 |
| [Between states](https://doomanalysis.com/societies/conflict/?measure=interstate) | 1990 | 2025 | 40 | 10 | 201 |
| [Interstate accord on internal conflict](https://doomanalysis.com/societies/conflict/?measure=mixed) | 1990 | 2025 | 61 | 6 | 474 |
| [Internal conflict](https://doomanalysis.com/societies/conflict/?measure=internal) | 1990 | 2025 | 81 | 6 | 1,614 |
| [Local agreements](https://doomanalysis.com/societies/conflict/?measure=local) | 1991 | 2025 | 25 | 3 | 428 |
| [Talks and procedures](https://doomanalysis.com/societies/conflict/?measure=preliminary) | 1990 | 2025 | 73 | 8 | 679 |
| [Partial framework](https://doomanalysis.com/societies/conflict/?measure=partial) | 1990 | 2025 | 90 | 4 | 761 |
| [Comprehensive framework](https://doomanalysis.com/societies/conflict/?measure=framework) | 1990 | 2025 | 56 | 2 | 148 |
| [Implementation or revision](https://doomanalysis.com/societies/conflict/?measure=implementation) | 1990 | 2025 | 73 | 10 | 529 |
| [Renewal](https://doomanalysis.com/societies/conflict/?measure=renewal) | 1990 | 2022 | 23 | 1 | 55 |
| [Ceasefire arrangements](https://doomanalysis.com/societies/conflict/?measure=ceasefire) | 1990 | 2025 | 58 | 9 | 540 |
| [Other stage](https://doomanalysis.com/societies/conflict/?measure=otherStage) | 2018 | 2021 | 4 | 1 | 5 |
| [Ceasefire provisions](https://doomanalysis.com/societies/conflict/?measure=ceasefireTerms) | 1990 | 2025 | 79 | 13 | 1,175 |
| [Disarmament and reintegration](https://doomanalysis.com/societies/conflict/?measure=disarmament) | 1990 | 2025 | 71 | 9 | 719 |
| [Foreign force withdrawal](https://doomanalysis.com/societies/conflict/?measure=withdrawal) | 1990 | 2025 | 49 | 6 | 199 |
| [International peace missions](https://doomanalysis.com/societies/conflict/?measure=peacekeepers) | 1990 | 2025 | 77 | 7 | 758 |
| [Elections](https://doomanalysis.com/societies/conflict/?measure=elections) | 1990 | 2025 | 70 | 2 | 414 |
| [Political power sharing](https://doomanalysis.com/societies/conflict/?measure=politicalSharing) | 1990 | 2025 | 65 | 1 | 389 |
| [Territorial power sharing](https://doomanalysis.com/societies/conflict/?measure=territorialSharing) | 1990 | 2025 | 49 | 1 | 298 |
| [Economic power sharing](https://doomanalysis.com/societies/conflict/?measure=economicSharing) | 1991 | 2021 | 38 | 4 | 184 |
| [Military power sharing](https://doomanalysis.com/societies/conflict/?measure=militarySharing) | 1991 | 2025 | 48 | 2 | 265 |
| [Ethnic or national groups](https://doomanalysis.com/societies/conflict/?measure=identity) | 1990 | 2025 | 73 | 6 | 549 |
| [Religious groups](https://doomanalysis.com/societies/conflict/?measure=religionTerms) | 1990 | 2025 | 69 | 5 | 324 |
| [Women and girls](https://doomanalysis.com/societies/conflict/?measure=genderTerms) | 1990 | 2025 | 67 | 8 | 582 |
| [Refugees and displaced people](https://doomanalysis.com/societies/conflict/?measure=displaced) | 1990 | 2025 | 73 | 9 | 712 |
| [Civilian protection](https://doomanalysis.com/societies/conflict/?measure=civilianTerms) | 1990 | 2025 | 49 | 9 | 228 |
| [Assistance to victims](https://doomanalysis.com/societies/conflict/?measure=victims) | 1990 | 2025 | 61 | 10 | 328 |
| [Amnesty and pardons](https://doomanalysis.com/societies/conflict/?measure=amnesty) | 1990 | 2025 | 58 | 3 | 265 |
| [Natural resources](https://doomanalysis.com/societies/conflict/?measure=resources) | 1990 | 2025 | 65 | 6 | 362 |
| [Water and waterways](https://doomanalysis.com/societies/conflict/?measure=waterTerms) | 1990 | 2025 | 62 | 7 | 314 |

### Bilateral records

The unit varies by row. Places count reporters for goods, senders for missions, member delegations for recorded UN votes, contributors for peacekeeping, and both parties for undirected pairs. The last three rows count each pair only once.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [IMF · reported annual goods flows](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU) | 1948 | 2025 | 209 | 209 | 2,129,295 |
| [IMF · counterpart annual goods flows](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU) | 1948 | 2025 | 116 | 1 | 69,496 |
| [UN · recorded vote positions including X](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU#votes) | 1946 | 2026 | 193 | 193 | 938,108 |
| [Diplometrics · directed mission years](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU#missions) | 1960 | 2025 | 197 | 196 | 441,589 |
| [UN · positive contributor mission months](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU#peacekeeping) | 1990 | 2020 | 156 | 121 | 152,208 |
| [DTA · agreement pair years](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU#treaties) | 1958 | 2023 | 205 | 205 | 141,319 |
| [ATOP · alliance pair years](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU#security) | 1946 | 2003 | 177 | 170 | 57,754 |
| [DCAD · cooperation agreements by signature](https://doomanalysis.com/societies/relations/?country=FRA&partner=DEU#cooperation) | 1980 | 2010 | 146 | 62 | 1,163 |

### Multilateral institutions

One date per customs territory or member, with the EU instrument shown for each of the 27 participating states. Vote allocations count dated institutional reports, including the 2021 IMF count without a share. Cook Islands votes stay in the AIIB denominator outside the atlas.

| Measure | First | Last | Places | Places in last year | Records |
| --- | ---: | ---: | ---: | ---: | ---: |
| [GATT 1947](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA#multilateral) | 1948 | 1994 | 127 | 14 | 127 |
| [Accession working party](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA#multilateral) | 1987 | 2022 | 22 | 1 | 22 |
| [WTO membership](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA#multilateral) | 1995 | 2024 | 165 | 2 | 165 |
| [Trade facilitation](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA#multilateral) | 2017 | 2026 | 161 | 1 | 161 |
| [Fisheries subsidies](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA#multilateral) | 2025 | 2026 | 125 | 9 | 125 |
| [IMF · voting rights](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA&bank=IMF#institutions) | 2018 | 2026 | 191 | 188 | 1,695 |
| [IBRD · voting rights](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA&bank=IBRD#institutions) | 2026 | 2026 | 189 | 189 | 189 |
| [IDA · voting rights](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA&bank=IDA#institutions) | 2026 | 2026 | 175 | 175 | 175 |
| [IFC · voting rights](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA&bank=IFC#institutions) | 2010 | 2026 | 186 | 186 | 3,137 |
| [MIGA · voting rights](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA&bank=MIGA#institutions) | 2026 | 2026 | 182 | 182 | 182 |
| [AIIB · voting rights](https://doomanalysis.com/societies/relations/?country=FRA&partner=DZA&bank=AIIB#institutions) | 2026 | 2026 | 105 | 105 | 105 |

### India

[2024 Lok Sabha](https://doomanalysis.com/societies/politics/?country=IND#india) · 36 states and territories, 543 seats, 542 contested. 8,359 candidate counts including 3,921 independent candidates. 638,990,692 candidate votes.

### Switzerland

The seven cabinet seats are counted afresh after each National Council election.

| Measure | First | Last | Records |
| --- | ---: | ---: | ---: |
| [Federal yes or no proposals](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1866 | 2026 | 709 |
| [Both majorities required](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1866 | 2026 | 485 |
| [Proposals with turnout](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1910 | 2026 | 641 |
| [Canton proposal results](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1866 | 2026 | 18,132 |
| [Yes or no recommendations used in comparisons](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1971 | 2026 | 5,678 |
| [National Council elections](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1971 | 2023 | 14 |
| [Canton election returns](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1971 | 2023 | 362 |
| [Members of the cabinet on 1 January after each election](https://doomanalysis.com/societies/politics/?country=CHE#swiss) | 1972 | 2024 | 98 |
