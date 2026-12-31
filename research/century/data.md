# Data behind the century engine

Every dataset read by the scripts of `scripts/century/`: what is taken, where it comes from, its terms and how to cite it.
Checked on 23 December 2026. On that day the files were downloaded again from the addresses given here, and the new copies were identical to the ones used, byte for byte.
There are three exceptions, each marked where it is listed: the coups, the survey on safety and the trade data. The five files of the International Monetary Fund were added later that day and downloaded once.

## Settle before publishing

1. **Correlates of War.** Its terms forbid commercial use, and forbid passing the data to anyone else without written permission. No list of theirs is in the data files of this repository. Two of their files are still read:
   the alliances, to fit one weight in `pairs.json`, and the list of states, to know which years count. Borders come from Natural Earth and today's pacts from Wikipedia.
2. **Ethnic Power Relations.** Its licence is CC BY-NC-SA 4.0: no commercial use, and anything derived carries the same licence. `shut` and `groups` in `starts/*.json` are derived from it.
3. **V-Dem.** Its licence is CC BY-SA 4.0: anything derived carries the same licence. `libdem` in `starts/*.json` and `history.json` is V-Dem's own index, and `rights.json` holds three more.
4. **Wikipedia.** Its text is under CC BY-SA 4.0. `pacts` in `pairs.json` is taken from its list of military alliances.
5. **EM-DAT.** It is free for non-commercial use only, and a substantial part of it may not be passed on. `disasters.json` holds weights fitted on it and the sizes of its disasters as multiples of a threshold, no table.
6. **This repository has no licence file.** One licence cannot cover these and the rest. State the terms of the data apart from those of the code.

## Files

Put each file in the raw folder under the name in the first column. "Years" are the years used, not all the years in the file.

### Conflict, power and states

| File | Dataset and version | Taken | Years | Address |
|---|---|---|---|---|
| `acd/a.zip` | UCDP/PRIO Armed Conflict Dataset 26.1 | The worst conflict inside each country and between states, each year: none, 25 battle deaths, 1,000 battle deaths. The United States against al-Qaeda is left out from 2001. UCDP files Israel's fighting with Palestinian groups and with Hezbollah under Israel: here the first counts in Palestine from 1994, the second in Lebanon. The fights of two armies that it files inside one state count between the two where `between.json` says so | 1950–2025 | [csv, zipped](https://ucdp.uu.se/downloads/ucdpprio/ucdp-prio-acd-261-csv.zip) |
| `brd/a.zip` | UCDP Battle-Related Deaths 26.1, by conflict | Best estimate of battle deaths: by country and year, and by pair of states | 1989–2025 | [csv, zipped](https://ucdp.uu.se/downloads/brd/ucdp-brd-conf-261-csv.zip) |
| `term/a.zip` | UCDP Conflict Termination 3, by conflict | How each conflict ended, inside countries and between states | 1946–2019 | [The site](https://ucdp.uu.se/downloads/) now offers version 4 (2024) |
| `src/data/century/endings.json`, in the repository | Typed by hand from UCDP Conflict Termination 4 (2024), whose last ending is of 2023, UCDP/PRIO 26.1 for conflicts that fell quiet in 2024, Correlates of War 4.0 and two pages of Wikipedia | The endings from 2020 to 2024, 16 capitals taken by rebels while others fought on, and the winners of the wars of 1967 and 1973 between Egypt and Israel, which the file gives to Egypt. Each row names its source. Where a row and the file hold the same conflict and year, the row counts | 1967–2024 | [conflicts](https://ucdp.uu.se/downloads/monadterm/UCDPConflictTerminationDataset_v4_2024_Conflict.csv), [pairs of opponents](https://ucdp.uu.se/downloads/monadterm/UCDPConflictTerminationDataset_v4_2024_Dyad.csv) |
| `src/data/century/rebels.json`, in the repository | Typed by hand. `named` gives the name under which the Non-State Actor data hold a group that UCDP calls otherwise; `read` the strength of rebels they do not hold, read by Claude from the source in each row; `apart` three endings that were a coup or an uprising | How strong the rebels of each ending were | 1946–2024 | in each row |
| `src/data/century/claims.json`, in the repository | Typed by hand | 53 pairs of states without a land border that quarrel over islands, waters or land, with the years and a source | 1950–2026 | in each row |
| `src/data/century/between.json`, in the repository | Typed by hand | 17 states in which the army of a neighbour fought and UCDP names a conflict inside: whether the fight counts between the two states or inside, by the years and numbers of UCDP, and the cases left out | 1963–2025 | in each row |
| `coups2/c.csv` | Powell and Thyne, Global Instances of Coups, version of 29 August 2026 | Coups tried and coups that succeeded | 1950–2025 | [csv](https://jonathanmpowell.com/wp-content/uploads/2026/08/pt_20260829.csv), see the note below |
| `epr/e.csv` | Ethnic Power Relations, Core 2021 | Share of the relevant population shut out of central power, and number of groups. The status of 2021 is carried to 2025 | 1950–2021 | [csv](https://icr.ethz.ch/data/epr/core/EPR-2021.csv) |
| `alliance/a.zip` | Correlates of War, Formal Alliances 4.1 | Pairs bound by a defence pact, from `alliance_v4.1_by_dyad_yearly.csv`. Only to fit how much a pact weighs; carried to 2025 with the pacts typed in `pairs.py` | 1950–2012 | [csv, zipped](https://correlatesofwar.org/wp-content/uploads/version4.1_csv.zip) |
| `states/s.csv` | Correlates of War, State System Membership, version 2016 | The years in which each country was a state. Those still states in 2016 are taken to go on | 1950–2016 | [csv](https://correlatesofwar.org/wp-content/uploads/states2016.csv). The site now offers a version 2024 |
| `libdem/d.csv` | V-Dem 16, liberal democracy index, through Our World in Data | The index, 0 to 1. Palestine is the average of the West Bank and Gaza, weighted three to two by people | 1950–2025 | [csv](https://ourworldindata.org/grapher/liberal-democracy-index.csv?v=1&csvType=full&useColumnShortNames=true) |
| `ucdp26/GEDEvent_v26_*.csv` | UCDP Candidate Events 26.01.26.09, 26.0.10 and 26.0.11, provisional | Deaths of January to November 2026 in fighting between a government and an armed group (`scripts/century/seen.py`) | 2026 | [csv, by month](https://ucdp.uu.se/downloads/) |
| `nsa/nsa_v3.4_21November2013.asc` | Cunningham, Gleditsch and Salehyan, Non-State Actor data 3.4 | How strong the rebels of each conflict were against the army, matched to 148 of the endings of UCDP by name and to 79 more through `rebels.json` | 1946–2011 | [text](http://ksgleditsch.com/data/nsa_v3.4_21November2013.asc) |
| `rule/d.csv` | V-Dem 16, rule of law index, through Our World in Data | The index, 0 to 1: law in the life score | to 2025, read on 27 December 2026 | [csv](https://ourworldindata.org/grapher/rule-of-law-index.csv?v=1&csvType=full&useColumnShortNames=true) |
| `women/d.csv` | V-Dem 16, women’s civil liberties index, through Our World in Data | 0 to 1: movement, property, freedom from forced labour, access to justice. Half of liberties in the life score | to 2025, read on 27 December 2026 | [csv](https://ourworldindata.org/grapher/women-civil-liberties-index.csv?v=1&csvType=full&useColumnShortNames=true) |
| `rights/d.csv` | V-Dem 16, civil liberties index, through Our World in Data | 0 to 1. The other half | to 2025, read on 27 December 2026 | [csv](https://ourworldindata.org/grapher/human-rights-index-vdem.csv?v=1&csvType=full&useColumnShortNames=true) |
| `eldem/d.csv` | V-Dem 16, electoral democracy index, through Our World in Data | Joined to the panel. No rate and no start file uses it | 1950–2025 | [csv](https://ourworldindata.org/grapher/electoral-democracy-index.csv?v=1&csvType=full&useColumnShortNames=true) |
| `occupation/o.csv.gz` | ILOSTAT, `EMP_TEMP_SEX_OCU_NB_A` | Jobs by occupation, from national surveys. Groups 1 to 4 of ISCO-08 are the office jobs of `jobs.json` | 2015 on, read on 27 December 2026 | [csv](https://rplumber.ilo.org/data/indicator/?id=EMP_TEMP_SEX_OCU_NB_A&format=.csv.gz) |
| `modelled/m.csv.gz` | ILOSTAT, `EMP_2EMP_SEX_OCU_NB_A` | The ILO’s own estimates: the share of office jobs where no survey since 2015 gives it, and the number of people in work | 2015–2025, read on 27 December 2026 | [csv](https://rplumber.ilo.org/data/indicator/?id=EMP_2EMP_SEX_OCU_NB_A&format=.csv.gz) |
| `graduates/w.zip` | World Bank, `SL.UEM.ADVN.ZS`, from the ILO | Graduates out of work, for the odds of unrest in `jobs.json` | To 2025, read on 27 December 2026 | `https://api.worldbank.org/v2/en/indicator/SL.UEM.ADVN.ZS?downloadformat=csv` |

Two sources are read from the repository itself:

| File | Dataset and version | Taken | Years |
|---|---|---|---|
| `node_modules/world-atlas/countries-50m.json` | Natural Earth, 1:50 million, through the package world-atlas 2.0.2 | `near.ts` measures which countries touch (`borders` in `starts/*.json`) and which lie within 240 kilometres of each other (`near` in `pairs.json`, 521 pairs) | The map of today. The borders that are gone, such as those of the Soviet Union, are typed in `panel.py` with their last year, from Correlates of War, [Direct Contiguity 3.2](https://correlatesofwar.org/data-sets/direct-contiguity/) |
| `public/atlas/society/density.bin`, `public/atlas/earth/elevation.bin`, `public/atlas/earth/weather/tmp-91.bin` | GHS-POP R2023A (people in 2020), ETOPO 2022 and CRU TS 4.10, as maps of the atlas, with the outlines of Natural Earth, 1:10 million | `where.ts` weighs the yearly temperature of each country by where its people live, and counts those under five metres (`where.json`) |
| `src/data/world/alliances.json` | Wikipedia, [List of military alliances](https://en.wikipedia.org/w/index.php?oldid=1384731810), as it stood on 9 November 2026 | The 713 pairs bound by a defence pact today (`pacts` in `pairs.json`). Which alliances promise defence is typed in `pairs.py` | 2025 |

**The coup file.** The copy used has other column names than the authors' file, and where it was downloaded from is not recorded. Its 497 coups were compared with the authors' file:
country, year and outcome are the same in every one. To rebuild it, rename `ccode` to `cow_code` and write `outcome` as `successful` where `coup` is 2 and `failed` where it is 1.

### People

All four files are from the United Nations, World Population Prospects 2024, in [one folder](https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_Demographic_Indicators_Medium.csv.gz). The years 2024 and 2025 are projections.

| File | Name in the folder | Taken | Years |
|---|---|---|---|
| `wppind/w.csv.gz` | `WPP2024_Demographic_Indicators_Medium.csv.gz` | Population, life expectancy, births per woman, child and infant deaths, median age, net migration, births, deaths | 1950–2025. For the start of 2025, migration is the United Nations' projection for 2030–2050. People, births and life expectancy of 2100 go to `united-nations.json`, for comparison only |
| `wppage/w.csv.gz` | `WPP2024_PopulationByAge5GroupSex_Medium.csv.gz` | People by five-year age group, and the share of women from 15 to 49. For past starts, also the death rates by age, worked out from how fast each group shrinks | 1950–2025 |
| `wppfert/w.csv.gz` | `WPP2024_Fertility_by_Age5.csv.gz` | The ages at which women have children, in the world and in each country | Each start year, and 2024 for the start of 2025 |
| `wpplife/w.csv.gz` | `WPP2024_Life_Table_Abridged_Medium_2024-2100.csv.gz` | Death rates by age against life expectancy, for `people.json` | Every fourth year, 2024–2100 |

Immigrants by country of origin are the United Nations' International Migrant Stock 2024: eight dates from 1990 to 2024. The table is the one of the [Migration pages](../society-coverage.md#migration-and-displacement), `src/data/atlas/society/migration.json.gz`. It serves the test in [arrivals.md](arrivals.md). `workers.py` takes from it where the foreigners of the six Gulf states come from, and writes `workers.json`: the shares of each country of origin at the last count before each start, those under 0.5% left out. The start of 1980 has no count and takes that of 1990. The early counts of Qatar look wrong (Indonesia a third, India missing). They concern a few hundred thousand people. The Emirates, Bahrain and Kuwait have nearly the same mix in 2024, so it is estimated there and not counted.

### Income, poverty and living conditions

| File | Dataset and version | Taken | Years | Address |
|---|---|---|---|---|
| `wdi-<code>/w.zip` | World Bank, World Development Indicators, update of 16 December 2026 | The indicators of the next table | See there | `https://api.worldbank.org/v2/en/indicator/<code>?downloadformat=csv` |
| `maddison2/m.csv` | Maddison Project Database 2023, through Our World in Data | Income per person. Its growth carries the World Bank series back where that one is missing. Its years from 1870 give each start the long average of growth (`long_run.py`) | 1870–2022 | [csv](https://ourworldindata.org/grapher/gdp-per-capita-maddison-project-database.csv?v=1&csvType=full&useColumnShortNames=true) |
| `pwt/p.dta` | Penn World Table 10.01 | Output at constant prices (`rgdpna`) by people. Only to judge breaks in the income record, see “Breaks in the record of incomes” below | 1950–2019 | [The site](https://www.rug.nl/ggdc/productivity/pwt/) now offers version 11.0 |
| `imf-<code>/i.json` | International Monetary Fund, World Economic Outlook, as served on 23 December 2026 | `PPPPC` income per person at purchasing power, `NGDP_RPCH` growth, `PPPGDP` output, `GGXWDG_NGDP` debt of all government. `LP`, people, was downloaded and is not used. The growth it expects for 2026 to 2031 sets the first years of each country's income: 2026 as it stands, the rest of the average of the six years to 2031 spread over the next five, and the middle one after | 1980–2031 | `https://www.imf.org/external/datamapper/api/v1/<code>`. The years after 2024 are the Fund's estimates and outlook |
| `weo-past/<year>-10.json` | International Monetary Fund, World Economic Outlook, October editions of 2008 to 2020 but 2011, through [DBnomics](https://db.nomics.world/IMF) | Growth of output that each edition expected. `fund.py` sets it, less the growth of people, against what came | 2008–2025 | `https://api.db.nomics.world/v22/series/IMF/WEO:<year>-10`, `NGDP_RPCH` |
| `gdp-usd/w.json`, `gdp-usd/imf.json` | World Bank, output in current dollars, and the Fund (April 2025) for Eritrea, South Sudan, Taiwan and Yemen | Dollars of trade for each international dollar, 2024 (`goods.ts`) | 2019–2024 | `https://api.worldbank.org/v2/country/all/indicator/NY.GDP.MKTP.CD` |
| `pip/p.csv` | World Bank, Poverty and Inequality Platform, version 20260922_2021_01_02_PROD, 2021 prices | Share of people under $10 a day, gaps filled by the World Bank. The middle and the average income of a day come from the same file at $20 | 1981–2025 | [csv](https://api.worldbank.org/pip/v1/pip?country=all&year=all&povline=10&fill_gaps=true&format=csv&version=20260922_2021_01_02_PROD) |
| `pip20/p.csv` | The same | Under $20 a day | 1981–2025 | The same with `povline=20` |
| `pip30/p.csv` | The same | Under $30 a day | 1981–2025 | The same with `povline=30` |
| `safe2/s.json` | United Nations SDG database, indicator 16.1.4 | Share of adults who feel safe walking alone at night. Latest survey, 94 countries and territories, for the start of 2025 | 2009–2024 | [json](https://unstats.un.org/SDGAPI/v1/sdg/Indicator/Data?indicator=16.1.4&pageSize=3000). The server writes the same 767 values in a slightly different form at each call |

Most poverty figures for 2025 are the World Bank's extrapolations: of 176 countries, 4 have a survey for that year.

| World Bank code | What it is | Years with data | Original source | Used for |
|---|---|---|---|---|
| NY.GDP.PCAP.PP.KD | Income per person, 2021 international dollars | 1990–2025 | World Bank | Rates, starts |
| NY.GDP.PCAP.KD | Income per person, constant dollars. Only its growth is used | 1960–2025 | World Bank | Rates, starts |
| SI.POV.GINI | Inequality | 1963–2025 | World Bank | Starts |
| EN.ATM.PM25.MC.M3 | Fine particles in the air | 1990–2023 | Global Burden of Disease 2023 | Starts: the share of people with clean air, from the average of the year (2023 for 2025) |
| EN.ATM.PM25.MC.T1.ZS | Share of people above the first WHO target for fine particles | 1990–2017 | Global Burden of Disease 2017 | How far the air people breathe is spread around a country’s average, in `fit.py` |
| VC.IHR.PSRC.P5 | Homicides | 1990–2023 | UN Office on Drugs and Crime | Starts |
| SH.H2O.BASW.ZS | Basic drinking water | 2000–2024 | WHO and UNICEF | Starts |
| EG.ELC.ACCS.ZS | Access to electricity | 1990–2024 | World Bank and partners | Starts |
| GC.DOD.TOTL.GD.ZS | Debt of the central government | 1970–2025 | International Monetary Fund | Starts, only where the Fund has no figure for all of government |
| NE.GDI.TOTL.ZS | Investment | 1960–2025 | World Bank | Panel only |
| SE.SEC.ENRR | Secondary school enrolment | 1970–2025 | UNESCO | Panel only |
| NE.TRD.GNFS.ZS | Trade | 1960–2025 | World Bank | Panel only |
| FP.CPI.TOTL.ZG | Inflation | 1960–2025 | International Monetary Fund | Panel only |

### Energy, carbon, temperature and trade

| File | Dataset and version | Taken | Years | Address |
|---|---|---|---|---|
| `co2/c.csv` | Our World in Data, CO2 and greenhouse gas data. Carbon from the Global Carbon Budget (2026), energy from the US Energy Information Administration and the Energy Institute | Carbon dioxide from fuel and cement, primary energy | 1950–2025 | [csv](https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-data.csv) |
| `energy/e.csv` | Our World in Data, energy data. Electricity from Ember (2026) and the Energy Institute (2025) | Electricity made, sun and wind, low-carbon share | Up to 2025 | [csv](https://raw.githubusercontent.com/owid/energy-data/master/owid-energy-data.csv) |
| Typed in `energy_income.py` | International Energy Agency, [Key World Energy Statistics 2009](https://www.lpl.arizona.edu/sites/default/files/resources/globalwarming/key-stats-2009.pdf), page 24, and Energy Information Administration, [Annual Energy Review 2003](https://webharvest.gov/peth04/20041024111943/http://www.eia.doe.gov/aer/pdf/pages/sec11.pdf), table 11.16 | Power made in the world and its split into coal, oil, gas and clean sources, for the years the file above lacks | 1973 and 1980 | See the names |
| Typed in `energy_income.py` | IPCC, 2006 Guidelines for National Greenhouse Gas Inventories, volume 2, table 1.4 | Carbon dioxide for each unit of heat from coal, oil and gas | One value each | [pdf](https://www.ipcc-nggip.iges.or.jp/public/2006gl/pdf/2_Volume2/V2_1_Ch1_Introduction.pdf) |
| `avgtemp/t.csv` | ERA5 monthly temperature, Copernicus, through Our World in Data | Average over the ten years before each past start. For 2025, the average of 2015–2024. It lacks five places, see the note below | 1971–2024 | [csv](https://ourworldindata.org/grapher/average-monthly-surface-temperature.csv?v=1&csvType=full&useColumnShortNames=true) |
| `src/data/atlas/products/*.json.gz`, in the repository | CEPII, BACI, HS 2022, version 202601 | Who sells and buys oil, gas, grain, fertilizer, chips, copper, rare earths, batteries and medicines | 2024 | [zip](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip), read by `npm run atlas:products`. Not downloaded again for this check |
| `src/data/century/famines.json`, in the repository | World Peace Foundation, The WPF Famine Dataset (2025), through Our World in Data | The famines of 100,000 deaths or more: country, years, deaths. Typed from the chart, the Sahel of 1969 to 1974 left out | 1968–2023 | [chart](https://ourworldindata.org/grapher/famines-and-the-deaths-in-them) |
| `emdat/deaths.csv` | EM-DAT, CRED / UCLouvain, through Our World in Data | Deaths in earthquakes, floods and storms by country and year, for `disasters.py` | 1965–2024 | [csv](https://ourworldindata.org/grapher/natural-disasters-deaths.csv?v=1&csvType=full&useColumnShortNames=true) |
| `inform/risk.csv` | INFORM Risk Index, European Commission, Joint Research Centre, through the Humanitarian Data Exchange. CC BY | People a year in strong shaking and in the winds of tropical cyclones, by country, for `disasters.py` | 2025 | [dataset](https://data.humdata.org/dataset/inform-risk-index) (1.8 MB) |
| `faostat`, only to work out `harvest-spread` in `parameters.json` | FAOSTAT, crops and livestock products | The world’s production of cereals | 1961–2024 | [zip](https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip) |
| `land/<code>.json`, for `pressure.py` only | World Bank, World Development Indicators, from FAO: `AG.LND.ARBL.HA`, `ER.H2O.INTR.PC`, `SN.ITK.DEFC.ZS` | Arable land, fresh water that rises inside the country, the share of people underfed | 1961–2023 | [arable land](https://data.worldbank.org/indicator/AG.LND.ARBL.HA), [water](https://data.worldbank.org/indicator/ER.H2O.INTR.PC), [underfed](https://data.worldbank.org/indicator/SN.ITK.DEFC.ZS) |
| `harvest/data/WLD.AG.PRD.CREL.MT.json`, `harvest/data/owid_cereal_production.csv`, for `pressure.py` only | World Bank and Our World in Data, from FAOSTAT | Cereals harvested, in the world and in each country | 1961–2024 | [world](https://data.worldbank.org/indicator/AG.PRD.CREL.MT), [countries](https://ourworldindata.org/grapher/cereal-production) |
| `ssp/SSP_database_2025.csv.gz`, only for `ssp.py` | International Institute for Applied Systems Analysis, SSP database 3.2 beta: OECD ENV-Growth 2025, IIASA-WiC POP 2025 | Income per person in the five scenarios, for the world and the 20 largest countries, against 2025 | 2025–2100 | [site](https://data.ece.iiasa.ac.at/ssp/) |

**Temperatures typed in `goods.ts`.** The Maldives 27.2 °C, Malta 19.3, Singapore 27.0 and Taiwan 20.3 are averages of 1995 to 2014, from ERA5 through the World Bank's [Climate Change Knowledge Portal](https://climateknowledgeportal.worldbank.org/).
The other countries have the average of 2015 to 2024, a warmer decade. Kosovo takes the figure of Albania, the first of its neighbours.

The Our World in Data addresses always serve the latest version. They will not return these files for ever. Keep a copy of the raw folder outside the repository.

## Terms and citations

"States" means that the page linked says so, and that it was opened for this check.

| Source | Terms | How to cite |
|---|---|---|
| UCDP, all files | [States CC BY 4.0](https://ucdp.uu.se/downloads/) | Davies, Pettersson and Öberg (2026), Organized violence 1989–2025, and violent political protests, Journal of Peace Research, [doi](https://doi.org/10.1093/jopres/xjag046). For the conflict dataset also Gleditsch, Wallensteen, Eriksson, Sollenberg and Strand (2002), Armed Conflict 1946–2001: A New Dataset, Journal of Peace Research 39(5) |
| Powell and Thyne | [The page](https://jonathanmpowell.com/coups/) states no licence and asks for a citation | Powell and Thyne (2011), Global instances of coups from 1950 to 2010: A new dataset, Journal of Peace Research 48(2), [doi](https://doi.org/10.1177/0022343310397436) |
| Ethnic Power Relations | [States CC BY-NC-SA 4.0](https://icr.ethz.ch/data/epr/core/) | Vogt, Bormann, Rüegger, Cederman, Hunziker and Girardin (2015), Integrating Data on Ethnicity, Geography, and Conflict, Journal of Conflict Resolution 59(7), 1327–1342 |
| Correlates of War, two files | [States](https://correlatesofwar.org/data-sets/): no commercial use, cite each dataset, no passing on without written permission, ask before any other posting | [Alliances](https://correlatesofwar.org/data-sets/formal-alliances/): Gibler (2009), International Military Alliances, 1648–2008, CQ Press. [States](https://correlatesofwar.org/data-sets/state-system-membership/): Correlates of War Project, State System Membership List, v2016 |
| Non-State Actor data | The page states no licence | Cunningham, Gleditsch and Salehyan (2013), Non-state actors in civil wars: A new dataset, Conflict Management and Peace Science 30(5) |
| World Peace Foundation | [CC BY 4.0](https://ourworldindata.org/famines) for the work of Our World in Data | World Peace Foundation (2025), The WPF Famine Dataset, processed by Our World in Data |
| EM-DAT | [Its terms](https://doc.emdat.be/docs/legal/terms-of-use/), read through a search on 24 December 2026, make it free for non-commercial use, ask for payment otherwise, and forbid passing on a substantial part. Fitted weights and ratios of sizes are kept, not the table | EM-DAT, CRED / UCLouvain, Brussels, processed by Our World in Data |
| FAOSTAT | One figure worked out from it is kept | Food and Agriculture Organization of the United Nations, FAOSTAT, Crops and livestock products |
| International Energy Agency, World Energy Outlook 2026, Annex A (`emitters.json`, `projections.json`, `energy.ts`) | The [report](https://www.iea.org/files/89d1ee44-1629-4c32-bf8f-1fa02fed074c/WorldEnergyOutlook2026.pdf) marks the pages of Annex A CC BY-NC-SA 4.0. A few figures are shown beside the engine’s | International Energy Agency (2026), World Energy Outlook 2026 |
| SSP database (`ssp.json`) | Not checked. Ratios worked out from it are kept | International Institute for Applied Systems Analysis (2025), SSP database 3.2 beta |
| VIEWS, in `bets-rivals.json` and `bets.json` | [States CC BY-SA 4.0](https://viewsforecasting.org/data/): anything derived carries the same licence | VIEWS Conflict Forecasts v. 2026_11_t01, and Hegre and others (2021), ViEWS2020, Journal of Peace Research 58(3), 599–611 |
| Natural Earth | [States](https://www.naturalearthdata.com/about/terms-of-use/) that its maps are in the public domain | Made with Natural Earth |
| GHS-POP R2023A | CC BY 4.0, as the atlas gives it | © European Union |
| CRU TS 4.10 | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/): a table derived from it carries the same licence, as the temperatures of `where.json` do | Harris and others (2020), University of East Anglia |
| ETOPO 2022 | Public domain | NOAA |
| AQUASTAT | Not checked. The figures of ten countries are cited in `dangers.json` | FAO |
| Wikipedia | [States CC BY-SA 4.0](https://en.wikipedia.org/wiki/Wikipedia:Copyrights) | The article and the revision read |
| V-Dem | [States CC BY-SA 4.0](https://www.v-dem.net/data/the-v-dem-dataset/) | Coppedge and others (2026), V-Dem Country-Year Dataset v16, Varieties of Democracy Project, [doi](https://doi.org/10.23696/vdemds26), processed by Our World in Data |
| World Population Prospects | [The results report](https://population.un.org/wpp/assets/Files/WPP2024_Summary-of-Results.pdf) puts its figures and tables under CC BY 3.0 IGO. The terms on the data site itself could not be read | United Nations, Department of Economic and Social Affairs, Population Division (2024), World Population Prospects 2024 |
| World Development Indicators | [CC BY 4.0](https://datacatalog.worldbank.org/public-licenses). The World Bank's own metadata gives this licence for each of the 13 indicators | World Bank (2026), World Development Indicators, with the code of the indicator and its original source |
| ILOSTAT | [CC BY 4.0](https://www.ilo.org/rights-and-permissions) | International Labour Organization (2026), ILOSTAT, with the code of the indicator |
| International Monetary Fund | [States](https://www.imf.org/en/About/copyright-and-terms) that its data may be copied, published and passed on with its name, unaltered or with every change stated. Commercial reuse and bulk downloads by a program need its permission | Source: International Monetary Fund, World Economic Outlook, https://www.imf.org/external/datamapper/datasets/WEO. Changed here: growth of output less the UN's growth of population, as the average pace of income per person to 2031 and the middle year after it, held within 6% a year of the engine’s rule |
| Poverty and Inequality Platform | [States CC BY 4.0](https://datacatalog.worldbank.org/search/dataset/0063646/poverty-and-inequality-platform-pip) | World Bank (2026), Poverty and Inequality Platform (version 20260922_2021_01_02_PROD), pip.worldbank.org, with the date of access |
| Older projections of the United Nations (`un-then.json` and `un-2000.json` in `src/data/century/world/`) | `un-then.json` names the source of every figure. `un-2000.json` holds the change expected in 171 countries, worked out by `un.py` from the [archive of the 2000 revision](https://population.un.org/wpp/assets/Excel%20Files/5_Archive/WPP2000-CSV-data.zip). The archive of the 2000 revision falls under the terms of World Population Prospects; the figures of 1980 and 1990 are single numbers quoted from other publications | The title of each revision, with its year |
| Maddison Project | [States CC BY 4.0](https://www.rug.nl/ggdc/historicaldevelopment/maddison/releases/maddison-project-database-2023). A chart of the data, or work on fewer than 12 countries, must also cite the original papers | Bolt and van Zanden (2024), Maddison-style estimates of the evolution of the world economy: A new 2023 update, Journal of Economic Surveys, [doi](https://doi.org/10.1111/joes.12618) |
| Penn World Table | [States CC BY 4.0](https://www.rug.nl/ggdc/productivity/pwt/), on the page of version 11.0 | Feenstra, Inklaar and Timmer (2015), The Next Generation of the Penn World Table, American Economic Review 105(10), 3150–3182 |
| Our World in Data | [CC BY 4.0](https://ourworldindata.org/faqs) for its own work. Data from others keep their own terms | The original source, "processed by Our World in Data". For the two large files, the authors named in the [carbon](https://github.com/owid/co2-data) and [energy](https://github.com/owid/energy-data) repositories |
| Global Carbon Budget | [Its site](https://globalcarbonbudget.org/) and its [data page](https://doi.org/10.18160/GCP-2025) showed no licence for the data | Friedlingstein and others (2026), Global Carbon Budget 2025, Earth System Science Data 18, 3211, [doi](https://doi.org/10.5194/essd-18-3211-2026) |
| Ember | [States CC BY 4.0](https://ember-energy.org/creative-commons/) | Ember (2026), Yearly Electricity Data |
| Energy Institute | Not read: the site refused the request | Energy Institute (2025), Statistical Review of World Energy |
| ERA5 | [States a CC BY licence](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-monthly-means) | Copernicus Climate Change Service, ERA5 monthly averaged data on single levels, [doi](https://doi.org/10.24381/cds.f17050d7), with the line "Contains modified Copernicus Climate Change Service information (2026)" |
| SDG database | Unclear. [UNdata](https://data.un.org/Host.aspx?Content=UNdataUse) allows free copying with a citation. The [general terms of the UN site](https://www.un.org/en/about-us/terms-of-use) allow personal, non-commercial use only. The terms on the SDG site itself could not be read | United Nations Statistics Division, Global SDG Indicators Database, indicator 16.1.4 |
| BACI | [States the Etalab 2.0 open licence](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) | Gaulier and Zignago (2010), BACI: International Trade Database at the Product-Level, CEPII Working Paper 2010-23 |

## What is in the repository and what is not

- **Not redistributed:** every file of the raw folder, the two tables that `near.ts` writes, `borders.csv` and `near.csv`, and the one that `panel.py` writes, `panel.csv`. Download the raw files from the addresses above. BACI's archive is not here either, only the 2024 purchases that `npm run atlas:products` takes from it.
- **In the repository, taken from the sources:** `starts/*.json` (one line for each country at each start: 1980, 1985, 1990, 1995, 2000, 2005, 2010 and 2025), `history.json` (ten yearly series from 1960), `people.json`, `pairs.json` and `goods.json`, all in `src/data/century/`.
- **In the repository, worked out by the project:** `long-run.json`, `energy.json`, `fund.json`, `hosts.json`, `edges.json`, `rates.json`, `tuned.json`, `workers.json`, `rival.json`, `replay.json`, `fresh.json`, `recalibrated.json`, `nested.json`, `bets.json`, `futures.json`, `spread.json`, `middle.json`, `weights.json` and `hinges.json`.

## What was not measured

`panel.py` leaves no gap in income and democracy, and `fit.py` stops if one appears. Until 23 December 2026 a missing income took the median of all countries and a missing democracy score took 0.3.
Now each start file ends with `filled`: what was not measured, how the value was come by, and where. `start.py` prints the same list.

**The year 2026.** The start file of 2025 gives each country the growth of its output per person in 2026 (`first`), by the Fund, and every start file the growth of its last three years (`lately`) and how long ago its last new conflict among them began (`began`).

- `known-2026.json`, typed by hand with its sources, holds what the Fund and UCDP do not: Cuba's output in 2026, by its government, and the coups tried in 2026.
- Afghanistan, Eritrea, Kosovo, Lebanon, North Korea, Palestine, Senegal and Syria have no figure for 2026. Their first year is played as the later ones are.
- Output becomes output per person with the growth of the population that the United Nations expect for 2026. For Cuba and Venezuela it is that of 2025.

**Incomes from the International Monetary Fund.** The World Bank gives no income at purchasing power for these places. Each takes the Fund's level of 2021 and moves by the growth of the World Bank's constant-dollar series, then Maddison's, then the Fund's.

| Place | 2025, in dollars of 2021 | How |
|---|---|---|
| South Sudan | 1,207 | The Fund's 1,334 for 2021. World Bank growth from 2008 to 2015, the Fund's growth after |
| Eritrea | 1,929 | The Fund's 1,821 for 2019, its last year, brought to the prices of 2021 (+5.9%, prices in the United States). No growth since |
| Taiwan, Venezuela, Yemen | 77,690, 6,506, 1,396 | The Fund's level of 2021. Before, Maddison's times 1.40 |

**Filled at the start of 2025.**

| What | Where | How |
|---|---|---|
| Income | Eritrea (2019), North Korea and Syria (2022), Cuba (2024) | The last known, in the year given. Cuba and North Korea are Maddison's figures times 1.40, the usual distance to the World Bank's |
| Growth of the last year | The same four | The engine takes 2% |
| Democracy | Bahamas, Belize | Judged: the average of Jamaica, Trinidad and Tobago and Barbados |
| | Brunei | Judged: the average of Oman, Qatar and the Emirates |
| | Puerto Rico | Judged: the score of the United States |
| Middle income | Cuba, Eritrea, North Korea, Puerto Rico, Venezuela | The World Bank's model gives households more of output than any like country, up to 154%. Set to the middle share of the 25 surveyed countries nearest in income |
| | Liberia, Palestine | Surveys of 2016 and 2023 give 104% and 103% of output. Set to the highest share of the same 25 countries |
| Inequality | 18 places without a published survey | From the distance between the average and the middle income in the World Bank's estimate |
| | 16 places | A survey more than ten years old |
| Debt | Cuba, North Korea, Somalia, Venezuela, Yemen | The engine takes 55% of output. The World Bank's file has 345,100% for Somalia, which is left out |
| | Syria | A figure more than ten years old |
| Homicides | 17 places | The middle of their region |
| | 19 places | A count more than ten years old |
| Fine particles | Hong Kong, Kosovo, Taiwan | The average of places nearby |
| Carbon | Puerto Rico | Its energy, at the carbon of the Dominican Republic's |
| Feeling safe | 122 places without a survey | From homicides |

**What households have.** The engine needs a middle income. Where 5 to 95 in 100 people live under $20 a day, it is the one that gives this share. Elsewhere it is the World Bank's own middle. In the 127 countries surveyed since 2018, Palestine left out, households have 15% to 89% of output, 39% in the middle one.
A country surveyed since 2018 keeps its figure, unless households would have more than all output. Venezuela shows how far an old survey can be carried: its last is from 2006, and the World Bank's model has stood in for it since.

**Past starts.** They hold only what lies before them, with one exception: where a country has no figure of its own yet, its first known level is used, carried back by the growth of the state that ruled it.
This gives the incomes of South Sudan (Sudan) in 1980, 1990 and 2000, Eritrea (Ethiopia) and Kosovo (Serbia) in 1980 and 1990, and Slovakia (Czechoslovakia) and Timor-Leste (Indonesia) in 1980. North Korea in 1980 has its level of 1990.
Democracy follows the same states for Kosovo, Montenegro and Timor-Leste. Bahrain, which V-Dem scores from 2002, takes the average of Oman, Qatar and the Emirates before. Jamaica in 1980 was no fill: it was the median country.
Years filled this way count as inputs of the rates. They do not count when growth and the drift of democracy are fitted.

## Breaks in the record of incomes

The World Bank’s series are joined from surveys, new bases and new borders. Some of the joints look like growth: Honduras went from $1,172 in 1990 to $4,580 in 2000, 14% a year, where Maddison has 1.2%. `panel.py` looks at every country whose growth differs from Maddison’s by more than 0.7 in logarithms over 10 or 20 years, or by more than 0.25 in a single year. In those countries each year that differs by more than 0.1 is settled by the other records, the Penn World Table and the Monetary Fund. Where they side with Maddison his growth is taken. Where none holds the year, the smaller change is taken. `gdpMended` marks the years in the panel.

| Mended with Maddison’s growth | Years |
|---|---|
| Bahrain | 1982 |
| Cambodia | 1994 |
| China | 1961, 1962 |
| Honduras | 1980, 1990, 1991, 1994–1997, 1999 |
| Hungary | 1965 |
| Iraq | 1973, 1980, 1981, 1990 |
| Kuwait | 1990, 1991 |
| Liberia | 1989 |
| Montenegro | 2000 |
| Qatar | 1985 |
| Saudi Arabia | 1970 |
| Sierra Leone | 1988, 1991, 1992, 1996, 1997, 2001, 2014 |
| Tanzania | 1970 |
| Turkmenistan | 1990, 1996 |
| United Arab Emirates | 1971–1973 |

What it moves most, in dollars of 2021: Honduras in 1990 from 1,172 to 3,370, Iraq in 1980 from 7,506 to 14,914, Tanzania in 1960 from 2,765 to 1,396, Hungary in 1960 from 5,132 to 7,253, Cambodia in 1990 from 2,646 to 1,572.

Looked at and kept, because the World Bank, the Penn World Table and the Fund agree against Maddison: Afghanistan, Algeria, Angola, Bosnia and Herzegovina, Gabon, Libya, Mongolia, Mozambique, Oman and Syria.

**China.** Its official growth is kept from 1963 on: 8.0% a year from 1978 to 2019, where Maddison has 5.5% and the Penn World Table 5.3%. The gap is spread over all these years and stays under the bounds above, so no break is mended. A start that learns from China’s record learns from the fastest of the three.

## What the reader should know about these data

- **Past starts use today's figures.** A run that starts in 1980 sees no year after 1980. But it reads the figures for those years as revised since, not as they were published then.
- **177 countries, 1950 to 2025, 13,452 rows.** Kept: places with at least 300,000 people in 2025, except eleven territories named in `panel.py`. Hong Kong and Puerto Rico are kept and never count as states. A country has rows before it was a state. The column `state` marks them, and the rates of conflict and coups are fitted without them.
- **Written by hand in the scripts,** with no dataset behind them: which countries have nuclear weapons and since when, and which countries were born after 1980 (`start.py`), who inherits the record of a state that no longer exists, which state ruled a place before it was one, which places stand in for those V-Dem does not score, the share of Palestinians who live in Gaza (two in five, typed from memory of the Palestinian Central Bureau of Statistics), and the state years of Kosovo and Palestine (`panel.py`), the defence pacts since 2013 and which alliances of Wikipedia's list promise defence (`pairs.py`). These lists need a source each.
- **Warheads** of the nine nuclear states are typed in `engine.ts`, from the military stockpiles of 2026 of the [Federation of American Scientists](https://fas.org/initiative/status-world-nuclear-forces/). Checked on 23 December 2026.
- **Feeling safe** is what people told a survey, or what their government reported of one. Where the engine takes it for less, section 12 of the guide says how much less.
- **Other numbers of the engine** are in `src/data/century/world/`, each with its own source. The chances of what history cannot measure are in `judgement.json`, with the separate readings and the panels of forecasters behind them. Country files list their sources one by one.
- **Country codes** are matched with the Python package country-converter 1.3.1, under the GPL 3.0 licence.

## Rebuild the numbers

The commands, in order, are in section 18 of [the engine guide](engine.md). `<raw>` is the folder of raw files. `<work>` is a folder outside the repository, where the tables made on the way are kept side by side.

`fit.py`, `start.py`, `pairs.py` and `tune.ts` accept `--starts` with a list of years, such as `--starts 1990,2000`. They then redo those years only, and the Python scripts write no report.
Without it, `fit.py`, `start.py` and `pairs.py` write 1980, 1990, 2000 and 2025, and the first and the last take the other years out of their files. So run all three again with `--starts 1985,1995,2005,2010`, every time.
`replay.ts --starts 1985,2010` runs some of the seven past starts and leaves the others as they are, if they were run as often.

The starts of 1985, 1995, 2005 and 2010 show whether the scores of 1980, 1990 and 2000 hold in other years. They end in 2025 too, and the last correction of the engine was made with their scores in view. So they are no blind test.

## Not verified

- The terms of the Energy Institute, the Global Carbon Budget, the SDG database and the data site of World Population Prospects.
- Where the reshaped coup file was first downloaded.
- The BACI archive was not downloaded again.
- The long-run projections of PwC (2017) and Goldman Sachs (2022), named in section 15 of the guide: both sites refused the request. Their order of economies was read in search results.
- The terms of the Climate Change Knowledge Portal and its four temperatures: the site refused the request.
