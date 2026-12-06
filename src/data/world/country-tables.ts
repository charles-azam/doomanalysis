import type { CountryTableSpec } from '../../model/countries.ts'

/**
 * Wikipedia's lists of countries read for the questions asked country by country, and the lists of armed conflicts
 * whose wars can start a catastrophe. Pointers only: the rows are read at these revisions by `npm run tables`.
 */
export const countryTables: CountryTableSpec[] = [
  {
    id: 'population',
    source: { article: 'List of countries and dependencies by population', revision: 1389783981, date: '2026-12-05' },
    header: 'Location | Population | % ofworld | Date | Source (official or fromthe United Nations) | Notes',
    value: 1,
  },
  {
    id: 'happiness',
    source: { article: 'World Happiness Report', revision: 1388764603, date: '2026-11-30' },
    header: 'Rank | Country or region | Life evaluation | GDP per capita | Social support | Healthy life expectancy | Freedom to make life choices | Generosity | Perceptions of corruption | Residual',
    after: '=== 2026 report ===',
    value: 2,
  },
  {
    id: 'income',
    source: { article: 'List of countries by GDP (PPP) per capita', revision: 1387682113, date: '2026-11-25' },
    header: 'Country / territory | IMF(2026) | World Bank(2025 or2024) | CIA(2023 or2024)',
  },
  {
    id: 'hdi',
    source: { article: 'List of countries by Human Development Index', revision: 1389813316, date: '2026-12-05' },
    header: 'Rank | Change in rank(2020–2025) | Country or territory | HDI (2025) | Average annual HDI growth(2010–2025)',
  },
  {
    id: 'fragility',
    source: { article: 'List of countries by Fragile States Index', revision: 1383825558, date: '2026-11-05' },
    header: 'Rank | Country | 2024 score | Change from 2023 | Change from 2022 | Change from 2021 | Change from 2020 | Change from 2019 | Change from 2018',
  },
  // How a woman lives: her safety, rights and health.
  {
    id: 'women',
    source: { article: 'Women, Peace and Security Index', revision: 1295989351, date: '2025-06-17' },
    header: 'Rank | Country | Score',
    after: '== Countries ==',
    value: 2,
    label: "Women's peace and security, 2023/24",
    unit: 'out of 1',
  },
  {
    id: 'child-marriage',
    source: { article: 'Child marriage', revision: 1389002364, date: '2026-12-01' },
    header: 'Country | % Females married < 18 | Year of assessment | Article | Ref',
    value: 1,
    label: 'Girls married before 18',
    unit: '%',
  },
  {
    id: 'genital-cutting',
    source: { article: 'Prevalence of female genital mutilation', revision: 1389090856, date: '2026-12-01' },
    header: '',
    form: 'sections',
    label: 'Female genital mutilation',
  },
  {
    id: 'maternal-deaths',
    source: { article: 'List of countries by maternal mortality ratio', revision: 1384514889, date: '2026-11-08' },
    header: 'Location | 2020 | 2010 | 2000 | 1985',
    value: 1,
    label: 'Mothers who die, per 100,000 births, 2020',
  },
  // How the low and middle class live, and where things are going.
  {
    id: 'poverty',
    source: { article: 'List of countries by percentage of population living in poverty', revision: 1375587568, date: '2026-09-18' },
    header: 'Country/Territory | Region | World BankIncome group(2025) | Poverty headcount ratio (2021 PPP) at | Year',
    subheader: '$3.00a day | $4.20a day | $8.30a day',
    value: 5,
    label: 'People living on less than $8.30 a day',
    unit: '%',
  },
  {
    id: 'median-income',
    source: { article: 'Median income', revision: 1388098005, date: '2026-11-26' },
    header: 'Country | Daily median income in USD (2021 PPP) | Annualgrowth (%) | Year',
    value: 1,
    label: 'Median income, a day',
    unit: '$',
  },
  {
    id: 'growth',
    source: { article: 'List of countries by real GDP growth rate', revision: 1389783429, date: '2026-12-05' },
    header: 'Country | 2013 | 2014 | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | Avg.',
    value: 14,
    label: 'Economic growth a year, 2013–2025',
    unit: '%',
  },
  {
    id: 'freedom',
    source: { article: 'List of freedom indices', revision: 1388552220, date: '2026-11-28' },
    header: 'Country/territory | Freedom in the World 2026 | Score change since 2025 | Index of Economic Freedom 2026 | Score | Press Freedom Index 2025 | Score | Democracy Index 2024 | Score',
    value: 1,
    label: 'Freedom in the World 2026',
    unit: 'out of 100',
  },
  {
    id: 'homicide',
    source: { article: 'List of countries by intentional homicide rate', revision: 1387576825, date: '2026-11-24' },
    header: 'Location | Rate | Year | Region | Subregion',
    value: 1,
    label: 'Murders a year, per 100,000 people',
  },
  {
    id: 'disaster-risk',
    source: { article: 'List of countries by natural disaster risk', revision: 1379960196, date: '2026-10-12' },
    header: 'Rank | Country | 2022 | 2016 | 2013 | 2012 | 2011',
    value: 2,
    label: 'World Risk Index 2022, natural disasters',
    unit: '%',
  },
  {
    id: 'density',
    source: { article: 'List of countries and dependencies by population density', revision: 1389242294, date: '2026-12-02' },
    header: 'Location | Density | Population | Land area | Ref.',
    subheader: '/km2 | /mi2 | km2 | mi2',
    value: 1,
    label: 'People per square kilometre',
  },
  {
    id: 'major-wars',
    source: { article: 'List of ongoing armed conflicts', revision: 1389836728, date: '2026-12-06' },
    header: 'Start ofconflict | Conflict | Continent | Location | Cumulative fatalities | 2025 fatalities | 2026 fatalities',
    after: '=== Major wars (10,000 or more combat-related deaths in current or previous year) ===',
    places: 3,
    name: 1,
    deaths: 5,
  },
  {
    id: 'minor-wars',
    source: { article: 'List of ongoing armed conflicts', revision: 1389836728, date: '2026-12-06' },
    header: 'Start ofconflict | Conflict | Continent | Location | Cumulative fatalities | 2025 fatalities | 2026 fatalities',
    after: '=== Minor wars (1,000–9,999 combat-related deaths in current or previous year) ===',
    places: 3,
    name: 1,
    deaths: 5,
  },
]
