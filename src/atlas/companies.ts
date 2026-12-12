import { byISO } from './data.ts'
import { chainMenu, diagram } from './chains.ts'

// A row describes one role at the date of the cited record. Never join these
// examples to a customs route. Dates without a separate observation are vintages.
export const sources = {
  dresden: ['ESMC · Dresden fab operations', 'https://www.esmc.eu/en/how_we_work.html'],
  alps: ['Swiss National Supercomputing Centre · Alps installation history','https://www.cscs.ch/computers/alps'],
  longi: ['LONGi · 2024 annual report, p. 119','https://static.longi.com/LON_Gi_Annual_Report_2024_7dc95fa57f.pdf#page=119'],
  aramco: ['Saudi Aramco · 2025 annual report, global refinery footprint','https://www.aramco.com/-/media/publications/corporate-reports/reports-and-presentations/2025/fy/saudi-aramco-ara-2025-english.pdf#page=59'],
  olam: ['Olam Agri · Nasarawa rice harvest visit','https://www.olamagri.com/news/newsbite/nigeria-federal-government-praises-strong-investment-in-rice-value-chain-and-csr'],
  airr: ['UK government · AI Research Resource', 'https://www.gov.uk/government/publications/ai-research-resource/airr-advanced-supercomputers-for-the-uk'],
  frontier: ['Oak Ridge National Laboratory · Frontier', 'https://www.ornl.gov/news/facts-about-frontier/'],
  seto: ['US Department of Energy · 2024 peer review, p. 18', 'https://www.energy.gov/sites/default/files/2024-03/SETO%202024%20Overview%20Deck-%20Tuesday%20Plenaries.pdf#page=18'],
  rewa: ['India · Prime Minister’s Office, PIB', 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1637549&lang=2&reg=3'],
  fertilisers: ['India · Department of Fertilizers, PIB', 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2246233&lang=1&reg=1'],
  gas: ['India · Cabinet, PIB', 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1808125&lang=2&reg=48'],
  refinery: ['US EIA · Refinery Capacity Report', 'https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-refinery-rankings.php'],
  gulf: ['US EIA · Gulf Coast shipments', 'https://www.eia.gov/Todayinenergy/detail.php?id=52919'],
} as const

type RecordSource = keyof typeof sources
type Facility = {
  id: string
  company: string
  corporation?: string
  gasSupplier?: 'GAIL'
  facility: string
  iso: string
  chain: 'ai' | 'food' | 'solar' | 'oil'
  stage: string
  role: string
  scope: string
  date: string
  value: number
  unit: string
  kind: 'Hardware' | 'Nameplate capacity' | 'Project capacity' | 'Unit capacity' | 'Operable capacity' | 'Installed capacity' | 'Planned capacity' | 'Reported yield' | 'Gross refining capacity'
  source: RecordSource
}

const refineries = [
  ['motiva', 'Motiva Enterprises LLC', 'Saudi Aramco', 'Port Arthur, Texas', 656400],
  ['galveston-bay', 'Marathon Petroleum Co LP', 'Marathon Petroleum Corp', 'Galveston Bay, Texas', 631000],
  ['garyville', 'Marathon Petroleum Co LP', 'Marathon Petroleum Corp', 'Garyville, Louisiana', 617000],
  ['beaumont', 'ExxonMobil Refining and Supply Co', 'ExxonMobil Corp', 'Beaumont, Texas', 612000],
  ['baytown', 'ExxonMobil Refining and Supply Co', 'ExxonMobil Corp', 'Baytown, Texas', 564500],
  ['baton-rouge', 'ExxonMobil Refining and Supply Co', 'ExxonMobil Corp', 'Baton Rouge, Louisiana', 523500],
  ['lake-charles', 'Citgo Petroleum Corp', 'PDV America Inc', 'Lake Charles, Louisiana', 471200],
  ['whiting', 'BP Products North America Inc', 'BP PLC', 'Whiting, Indiana', 435000],
  ['premcor', 'Premcor Refining Group. Inc', 'Valero Energy Corp', 'Port Arthur, Texas', 385000],
  ['carson', 'Tesoro Refining and Marketing Co', 'Marathon Petroleum Corp', 'Carson, California', 365000],
] as const

const urea = [
  ['ramagundam', 'Ramagundam Fertilizers and Chemicals Ltd (RFCL)', 'Ramagundam, Telangana'],
  ['gorakhpur', 'Hindustan Urvarak & Rasayan Limited (HURL)', 'Gorakhpur, Uttar Pradesh', 'GAIL'],
  ['sindri', 'Hindustan Urvarak & Rasayan Limited (HURL)', 'Sindri, Jharkhand', 'GAIL'],
  ['barauni', 'Hindustan Urvarak & Rasayan Limited (HURL)', 'Barauni, Bihar', 'GAIL'],
  ['panagarh', 'Matix Fertilizers and Chemicals Ltd', 'Panagarh, West Bengal'],
  ['gadepan', 'Chambal Fertilizers and Chemicals Ltd (CFCL)', 'Gadepan-III, Rajasthan'],
] as const

const rewaUnits = [
  ['mahindra', 'Mahindra Renewables Private Ltd'],
  ['acme', 'ACME Jaipur Solar Power Private Ltd'],
  ['arinsun', 'Arinsun Clean Energy Private Ltd'],
] as const

const records: Facility[] = [
  {
    id:'alps', company:'NVIDIA', facility:'Alps · Swiss National Supercomputing Centre, Lugano',
    iso:'CHE', chain:'ai',stage:'chips',role:'Grace Hopper processors',
    scope:'2,688 nodes with four sockets each. The count excludes the other processor types installed at Alps.',
    date:'Jan–Jun 2024 installation',value:10752,unit:'Grace Hopper sockets',kind:'Hardware',source:'alps',
  },
  {
    id:'dresden',company:'European Semiconductor Manufacturing Company (ESMC)',facility:'Dresden wafer fab',
    iso:'DEU',chain:'ai',stage:'fabrication',role:'Planned fabrication with TSMC process technology',
    scope:'ESMC describes a future plant for several process nodes. Its target spans applications. No AI-specific share is available.',
    date:'Plan accessed 12 Dec 2026',value:40000,unit:'300 mm wafers/month',kind:'Planned capacity',source:'dresden',
  },
  {
    id:'jiaxing',company:'LONGi Green Energy Technology',facility:'Jiaxing LONGi PV module project',
    iso:'CHN',chain:'solar',stage:'panels',role:'Monocrystalline modules',
    scope:'The reported project capacity covers a single module project. The annual report records mass production without specifying shipments here.',
    date:'2024 annual report',value:10,unit:'GW of modules/year',kind:'Project capacity',source:'longi',
  },
  {
    id:'nasarawa',company:'Olam Agri',facility:'Nasarawa rice farm and mill',
    iso:'NGA',chain:'food',stage:'rice',role:'Integrated rice farming and milling',
    scope:'Farm yield cited by the agriculture minister during a harvest visit. No crop year or independent measurement is supplied.',
    date:'28 Mar 2024 visit',value:4.3,unit:'tonnes of rice/hectare',kind:'Reported yield',source:'olam',
  },
  ...([['ras-tanura','Ras Tanura',550],['jazan','Jazan',400],['yanbu','Yanbu',250],['riyadh','Riyadh',130]] as const).map(([id,name,thousand]):Facility=>({
    id,company:'Saudi Aramco',facility:name+' refinery',iso:'SAU',chain:'oil',stage:'refining',role:'Refinery owner',
    scope:'Wholly owned in the report. Gross site capacity. The US series has its own calendar-day and distillation definitions.',
    date:'2025 annual report',value:thousand*1000,unit:'barrels/day',kind:'Gross refining capacity',source:'aramco'
  })),
  {
    id: 'isambard', company: 'Hewlett Packard Enterprise (HPE)', facility: 'Isambard-AI · National Composites Centre, Bristol',
    iso: 'GBR', chain: 'ai', stage: 'computers', role: 'Supplier of NVIDIA GH200 Grace Hopper superchips',
    scope: 'The University of Bristol operates the system. The count covers hardware in this installation.',
    date: '28 Sep 2026 report', value: 5448, unit: 'GH200 superchips', kind: 'Hardware', source: 'airr',
  },
  {
    id: 'dawn', company: 'Intel', facility: 'Dawn · University of Cambridge',
    iso: 'GBR', chain: 'ai', stage: 'chips', role: 'Data Centre GPU Max 1550 hardware',
    scope: 'Installed GPUs in Dawn. The record gives no utilization rate.',
    date: '28 Sep 2026 report', value: 1024, unit: 'GPUs', kind: 'Hardware', source: 'airr',
  },
  {
    id: 'frontier-amd', company: 'AMD', facility: 'Frontier · Oak Ridge National Laboratory, Tennessee',
    iso: 'USA', chain: 'ai', stage: 'chips', role: 'Instinct MI250X accelerators',
    scope: 'Four GPUs per compute node. The same system also appears under HPE.',
    date: '7 Nov 2023 report', value: 37632, unit: 'GPUs', kind: 'Hardware', source: 'frontier',
  },
  {
    id: 'frontier-hpe', company: 'Hewlett Packard Enterprise (HPE)', facility: 'Frontier · Oak Ridge National Laboratory, Tennessee',
    iso: 'USA', chain: 'ai', stage: 'computers', role: 'Cray EX cabinets and Slingshot interconnect',
    scope: 'Cabinet count for the installation that houses the AMD accelerators.',
    date: '7 Nov 2023 report', value: 74, unit: 'cabinets', kind: 'Hardware', source: 'frontier',
  },
  ...urea.map(([id, company, facility, gasSupplier]): Facility => ({
    id, company, facility, gasSupplier, iso: 'IND', chain: 'food', stage: 'nitrogen', role: 'Urea producer',
    scope: '12.7 lakh tonnes per year. The diagram measures the nitrogen in fertilizers. This record counts the full weight of urea.',
    date: '27 Mar 2026 report', value: 12.7 * 100000, unit: 'tonnes of urea/year', kind: 'Installed capacity', source: 'fertilisers',
  })),
  ...refineries.map(([id, company, corporation, facility, value]): Facility => ({
    id, company, corporation, facility, iso: 'USA', chain: 'oil', stage: 'refining', role: 'Atmospheric crude distillation',
    scope: 'EIA lists ' + corporation + ' as the corporation. Throughput and customers are unavailable here.',
    date: '1 Jan 2026', value, unit: 'barrels/calendar day', kind: 'Operable capacity', source: 'refinery',
  })),
  {
    id: 'qcells', company: 'Qcells', facility: 'Georgia module manufacturing',
    iso: 'USA', chain: 'solar', stage: 'panels', role: 'Solar module manufacturing',
    scope: 'DOE reports the company total in Georgia after expansion. GW measures rated module capacity, separate from electricity generated.',
    date: '2024 review', value: 5.1, unit: 'GW', kind: 'Nameplate capacity', source: 'seto',
  },
  {
    id: 'first-solar', company: 'First Solar', facility: 'Ohio module manufacturing',
    iso: 'USA', chain: 'solar', stage: 'panels', role: 'Solar module manufacturing',
    scope: 'DOE reports the company total in Ohio after expansion. This record supplies no link to the silicon inputs shown above the panel stage.',
    date: '2024 review', value: 6.3, unit: 'GW', kind: 'Nameplate capacity', source: 'seto',
  },
  {
    id: 'rewa', company: 'Rewa Ultra Mega Solar Limited (RUMSL)', facility: 'Rewa Solar Park, Madhya Pradesh',
    iso: 'IND', chain: 'solar', stage: 'solar', role: 'Solar park developer',
    scope: 'Whole project including the three generating units listed separately. Counting the park and its units together would double the capacity.',
    date: '9 Jul 2020 report', value: 750, unit: 'MW', kind: 'Project capacity', source: 'rewa',
  },
  ...rewaUnits.map(([id, company]): Facility => ({
    id, company, facility: 'Rewa Solar Park, Madhya Pradesh', iso: 'IND', chain: 'solar', stage: 'solar',
    role: 'Selected developer of one generating unit',
    scope: 'Part of the 750 MW Rewa project. The auction identifies the developer. Current ownership and realized generation are outside this record.',
    date: '9 Jul 2020 report', value: 250, unit: 'MW', kind: 'Unit capacity', source: 'rewa',
  })),
]

export const companies = records.map((r) => {
  const d = diagram({ slug: r.chain })
  const step = d.nodes.find((s) => s.id === r.stage)!
  const country = byISO[r.iso]
  const gas = r.gasSupplier === 'GAIL'
  return {
    ...r, gas, country, chainName: d.title, stageName: step.name, sourceLink: sources[r.source],
    url: '/companies/#' + r.id,
    stageLink: '/chains/' + r.chain + '/?stage=' + r.stage + '&country=' + r.iso,
    search: [r.company, r.corporation, r.facility, r.role, r.date, r.kind, r.unit, country.name, r.iso, d.title, step.name, gas ? 'GAIL natural gas' : ''].join(' '),
  }
})

export const companyChains = chainMenu.filter(({ slug }) => companies.some((r) => r.chain === slug))
export const companySearch = [
  { url: '/companies/', name: 'Companies and facilities', tag: 'Supply chains' },
  ...companies.map((r) => ({
    url: r.url,
    name: [r.company, r.corporation, r.facility, r.role, r.gas && 'GAIL natural gas'].filter(Boolean).join(' · '),
    tag: r.chainName + ' · ' + r.iso,
  })),
]

// These are small, source-specific pathways. Only explicit relationships from
// the identified source appear, independently of every trade/production share.
type Example = {
  title: string
  scope: string
  parts: { label: string; figure: string; note: string; source: RecordSource; site?: string }[]
}
export const examples: Partial<Record<string, Example>> = {
  ai: {
    title: 'Inside Isambard-AI',
    scope: 'UK AI Research Resource · 28 September 2026 report · Installed equipment only',
    parts: [
      { label: 'Hardware', figure: '5,448', note: 'NVIDIA GH200 Grace Hopper superchips', source: 'airr' },
      { label: 'Supplier', figure: 'HPE', note: 'Hewlett Packard Enterprise supplied the superchips.', source: 'airr', site: 'isambard' },
      { label: 'Operator', figure: 'University of Bristol', note: 'National Composites Centre, Bristol', source: 'airr' },
    ],
  },
  solar: {
    title: 'From Rewa Solar Park to Delhi Metro',
    scope: 'India · 9 July 2020 report · The allocation covers planned purchases. Delivered energy and panel suppliers are unavailable.',
    parts: [
      { label: 'Generating units', figure: '3 × 250 MW', note: 'Mahindra Renewables, ACME Jaipur Solar Power and Arinsun Clean Energy selected as developers', source: 'rewa' },
      { label: 'Project capacity', figure: '750 MW', note: 'Rewa Ultra Mega Solar Limited developed the park in Madhya Pradesh.', source: 'rewa', site: 'rewa' },
      { label: 'Planned energy allocation', figure: '24%', note: 'Delhi Metro’s share of project energy. The plan allocated the other 76% to state distributors.', source: 'rewa' },
    ],
  },
  food: {
    title: 'Natural gas for urea in India',
    scope: 'The gas supplier and the factory ratings come from separate reports. Neither identifies a farm or gives its fertilizer use.',
    parts: [
      { label: 'Natural gas supplier', figure: 'GAIL', note: 'India’s Cabinet names the supplier in March 2022.', source: 'gas' },
      { label: 'HURL plants', figure: '3 sites', note: 'Gorakhpur, Sindri and Barauni', source: 'gas', site: 'gorakhpur' },
      { label: 'Installed capacity per site', figure: '1,270,000', note: 'Tonnes of urea per year · March 2026 report', source: 'fertilisers' },
    ],
  },
  oil: {
    title: 'Fuel from the US Gulf Coast to the East Coast',
    scope: 'March 2022 · Average daily receipts by pipeline, tanker and barge · EIA gives regional flows without identifying the refineries.',
    parts: [
      { label: 'Gasoline received', figure: '1.9 million', note: 'Barrels per day · All three modes', source: 'gulf' },
      { label: 'Distillate received', figure: '0.9 million', note: 'Barrels per day · All three modes', source: 'gulf' },
      { label: 'Separate capacity measure', figure: '2.5 million', note: 'Barrels per day · Colonial Pipeline capacity in the June 2022 report', source: 'gulf' },
    ],
  },
}
