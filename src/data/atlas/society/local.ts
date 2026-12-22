import { acsDivisions, usScopes } from './us-local.ts'
import { indiaDivisions } from './india-local.ts'

const nomis = 'https://www.nomisweb.co.uk/output/census/2021/census2021-ts'
const ni = 'https://www.nisra.gov.uk/publications/census-2021-bulk-download'
const nrs = 'https://www.scotlandscensus.gov.uk/documents/2022-data-zone-area-data/'
const canada = 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=9810'

export const localSources = {
  ni,
  nrs,
  niReuse: 'https://www.nisra.gov.uk/crown-copyright',
  crown: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
  ons: 'https://www.nomisweb.co.uk/sources/census_2021_bulk',
  nrsIndex: 'https://www.nrscotland.gov.uk/publications/2022-census-geography-products/',
  nrsReuse: 'https://www.nrscotland.gov.uk/publications/geography-products-licensing-and-pricing/',
  nrsDisclosure:
    'https://www.scotlandscensus.gov.uk/about/2022-census/statistical-methodology/statistical-disclosure-control/',
  canada: 'https://www.statcan.gc.ca/en/terms-conditions/open-licence',
  swissReuse: 'https://www.bfs.admin.ch/fr/utilisation-commerciale',
  swissConfidence: 'https://dam-api.bfs.admin.ch/hub/api/dam/assets/2422827/master#page=89',
  swissMigration: 'https://dam-api.bfs.admin.ch/hub/api/dam/assets/11607855/master#page=2',
  brazilEthnic: 'https://www.ibge.gov.br/brasil-indigena/',
  brazilRace: 'https://anuario.ibge.gov.br/images/aeb/2024/s2/2_pdf/s2t1401.pdf#page=1',
  brazilQuestions: 'https://educa.ibge.gov.br/professores/educa-atividades/22062-populacao-e-culturas-indigenas.html',
  brazilSample:
    'https://www.ibge.gov.br/estatisticas/sociais/populacao/22827-censo-demografico-2022.html?edicao=43582&t=resultados',
  brazilReuse: 'https://www.gov.br/governodigital/pt-br/dados-abertos/dados-abertos',
}

type Measure = {
  name: string
  source: string
  url: string
  main: number
  detail: string
  file?: string
  national?: string
  denominator?: string
  estimate?: boolean
}
export type LocalSource = {
  heading: string
  region: string
  reference: string
  date: number
  count: number
  topics: Record<string, Measure>
  initial?: { x: number; y: number; k: number }
}

const ons = (code: string, name: string, main: number, detail: string): Measure => ({
  name,
  source: 'ONS · TS' + code,
  url: 'https://www.ons.gov.uk/datasets/TS' + code + '/editions/2021/versions/' + (code === '027' ? 2 : 1),
  main,
  detail,
  file: nomis + code + '.zip',
})
const nIreland = (code: string, name: string, main: number, detail: string): Measure => ({
  name,
  source: 'NISRA · MS-B' + code,
  url: ni,
  main,
  detail,
})
const scotland = (code: string, name: string, main: number, detail: string): Measure => ({
  name,
  source: 'NRS · UV' + code,
  url: nrs,
  main,
  detail,
})
const statcan = (code: string, name: string, main: number, detail: string): Measure => ({
  name,
  source: 'Statistics Canada · 98-10-' + code + '-01',
  url: canada + code + '01',
  main,
  detail,
})

const swissBook = (id: number) => 'https://dam-api.bfs.admin.ch/hub/api/dam/assets/' + id + '/master'
const swiss = (id: number, name: string, main: number, detail: string, national?: number): Measure => ({
  name,
  source: 'FSO · Structural Survey',
  url: swissBook(id),
  national: national ? swissBook(national) : undefined,
  main,
  detail,
})

const sidra = (id: number) => 'https://sidra.ibge.gov.br/tabela/' + id
const brazil = (id: number, name: string, main: number, detail: string, denominator?: number): Measure => ({
  name,
  source: 'IBGE · SIDRA ' + id,
  url: sidra(id),
  main,
  detail,
  denominator: denominator ? sidra(denominator) : undefined,
  estimate: id === 9537 || id === 10204,
})

export const divisions: Record<string, LocalSource> = {
  ...acsDivisions,
  ...indiaDivisions,
  ew: {
    heading: 'England & Wales',
    region: 'Local authority',
    reference: 'England & Wales',
    date: 2021,
    count: 174,
    initial: { x: 949, y: 866, k: 1.75 },
    topics: {
      religion: ons(
        '030',
        'Religion',
        1,
        'All usual residents. The voluntary question asked about affiliation and includes people who did not answer.',
      ),
      ethnicity: ons(
        '021',
        'Ethnic group',
        11,
        'All usual residents. Broad groups contain the detailed rows printed beneath them.',
      ),
      language: ons(
        '024',
        'Main language',
        19,
        'Residents aged 3+. In Wales, English and Welsh share one category. Language families overlap their detailed rows.',
      ),
      identity: ons(
        '027',
        'National identity',
        3,
        'All usual residents. Combined national identities are distinct responses.',
      ),
      english: ons(
        '029',
        'English proficiency',
        2,
        'Residents aged 3+. Proficiency levels refer to people with a main language other than English, or English or Welsh in Wales.',
      ),
      faithHouse: ons(
        '075',
        'Religions within households',
        6,
        'At least two stated religions is separate from sharing a home with a person reporting no religion.',
      ),
      languageHouse: ons(
        '026',
        'Languages within households',
        4,
        'Households by whether partners, generations or other members report different main languages.',
      ),
      ethnicHouse: ons(
        '023',
        'Ethnic groups within households',
        4,
        'Households by whether ethnic groups differ between partners, generations or other members.',
      ),
    },
  },
  ni: {
    heading: 'Northern Ireland',
    region: 'District',
    reference: 'Northern Ireland',
    date: 2021,
    count: 11,
    initial: { x: 669, y: 676, k: 7.6 },
    topics: {
      religion: nIreland(
        '19',
        'Religion',
        1,
        'All usual residents. Catholic includes Catholic and Roman Catholic. People who did not answer remain in the base.',
      ),
      upbringing: nIreland(
        '23',
        'Religion or upbringing',
        1,
        'All usual residents. This table includes the religion a person was brought up in when current religion was absent.',
      ),
      identity: nIreland(
        '15',
        'National identity',
        3,
        'All usual residents. A person reporting several identities appears in one combined category.',
      ),
      ethnicity: nIreland('01', 'Ethnic group', 12, 'All usual residents by self-reported ethnic group.'),
      language: nIreland('12', 'Main language', 2, 'Residents aged 3+. The table lists one main language per person.'),
      english: nIreland(
        '14',
        'English proficiency',
        2,
        'Residents aged 3+. People whose main language is English are counted separately from the four proficiency levels.',
      ),
    },
  },
  sc: {
    heading: 'Scotland',
    region: 'Council',
    reference: 'Scotland',
    date: 2022,
    count: 32,
    initial: { x: 802, y: 351, k: 1.7 },
    topics: {
      religion: scotland(
        '205',
        'Religion',
        11,
        'All residents. People who did not state a religion remain in the base.',
      ),
      ethnicity: scotland('201', 'Ethnic group', 8, 'All residents. Broad and detailed responses overlap.'),
      identity: scotland(
        '202',
        'National identity',
        3,
        'All residents. Combined identities appear as separate categories.',
      ),
      language: scotland('212', 'Main language', 2, 'Residents aged 3+. Gaelic and Scots are separate categories.'),
      english: scotland(
        '210',
        'English skills',
        3,
        'Residents aged 3+. Speaking, reading, writing and understanding are combined by the census.',
      ),
      ethnicHouse: scotland(
        '203',
        'Ethnic groups within households',
        4,
        'All occupied households. Differences within partnerships can occur alongside differences between generations.',
      ),
    },
  },
  can: {
    heading: 'Canada',
    region: 'Census division',
    reference: 'Canada',
    date: 2021,
    count: 293,
    topics: {
      religion: statcan(
        '0354',
        'Religion',
        24,
        'Private households · 25% sample. One affiliation per person. Christian denominations are also counted in the Christian total.',
      ),
      language: statcan(
        '0193',
        'Language most often at home',
        4,
        'All non-institutional residents. Multiple languages spoken equally often have separate combined rows. Language families include the detailed rows.',
      ),
      official: statcan(
        '0193',
        'First official language spoken',
        2,
        'All non-institutional residents. The census derives this classification from language questions.',
      ),
      origin: statcan(
        '0357',
        'Ethnic or cultural origin',
        1,
        'Private households · 25% sample. Ancestral origins can overlap. Single and multiple responses use their respective respondent totals.',
      ),
    },
  },
  che: {
    heading: 'Switzerland',
    region: 'Canton',
    reference: 'Switzerland',
    date: 2024,
    count: 26,
    topics: {
      religion: swiss(
        36347560,
        'Religion over time',
        7,
        'One affiliation per person. Other Christian includes Old Catholic. The Muslim category includes related communities.',
      ),
      language: swiss(
        36399483,
        'Main languages over time',
        2,
        'Up to three languages a person knows best. German includes Swiss German.',
      ),
      affiliation: swiss(
        36347567,
        'Religion by group',
        8,
        'One affiliation per person. The Muslim category includes related communities.',
        36347562,
      ),
      main: swiss(
        36399500,
        'Main languages by group',
        2,
        'Up to three languages a person knows best. German includes Swiss German.',
        36399498,
      ),
      multiple: swiss(
        36399598,
        'Number of main languages',
        2,
        'People reporting one, two or three main languages.',
        36399604,
      ),
      home: swiss(
        36399541,
        'Languages at home',
        1,
        'Multiple answers possible. The survey separates Swiss German and German.',
        36399538,
      ),
      work: swiss(36399568, 'Languages at work', 7, 'Employed residents only. Multiple answers possible.', 36399555),
      study: swiss(
        36399584,
        'Languages in education',
        7,
        'Residents in education or training only. Multiple answers possible.',
        36399574,
      ),
    },
  },
  bra: {
    heading: 'Brazil',
    region: 'State or DF',
    reference: 'Brazil',
    date: 2022,
    count: 27,
    topics: {
      religion: brazil(
        9537,
        'Religion',
        2,
        'Residents aged 10+. Preliminary census sample estimates, rounded independently.',
      ),
      colour: brazil(
        9606,
        'Colour or race',
        4,
        'All residents. IBGE’s five response categories retain their Portuguese labels. No answer equals the total less these five groups.',
      ),
      indigenous: brazil(
        9845,
        'Indigenous population',
        1,
        'All residents. IBGE combines the colour or race response and a separate question in designated localities.',
        9606,
      ),
      declarations: brazil(
        10426,
        'Indigenous group responses',
        1,
        'All Indigenous residents. Number of groups reported by each person.',
      ),
      peoples: brazil(
        10395,
        'Indigenous peoples',
        330,
        'All Indigenous residents. Up to two groups per person. Broad categories include the numbered subgroups.',
        10426,
      ),
      spoken: brazil(
        10392,
        'Indigenous language use',
        1,
        'Indigenous residents aged 2+. Number of Indigenous languages used at home.',
      ),
      languages: brazil(
        10423,
        'Indigenous languages',
        292,
        'Indigenous residents aged 2+. Up to three languages used at home. Families include the numbered subgroups.',
        10392,
      ),
      indigFaith: brazil(
        10204,
        'Religion of Indigenous residents',
        2,
        'Indigenous residents aged 10+. Preliminary census sample estimates, rounded independently.',
      ),
    },
  },
}
export const localCountries: Record<string, string[]> = {
  USA: usScopes,
  IND: Object.keys(indiaDivisions),
  PRI: ['pri'],
  GBR: ['ew', 'ni', 'sc'],
  CAN: ['can'],
  CHE: ['che'],
  BRA: ['bra'],
}
export function localTitle({ id }: { id: string }) {
  if (id === 'IND') return '2011 census'
  return id === 'CHE' ? 'Canton survey' : id === 'USA' || id === 'PRI' ? 'Community survey' : 'Regional census'
}
