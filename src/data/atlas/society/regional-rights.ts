import { regionalSources } from './regional.ts'

// The GHS-SPAS archive has a collection licence. Its accompanying ReadMe
// files also give country-specific credits for tables and source geometry.
export type Credit = { label: string; href?: string }
const link = (label: string, href?: string): Credit => ({ label, href })
const openData = 'https://creativecommons.org/licenses/by/4.0/'
const igo = 'https://creativecommons.org/licenses/by/3.0/igo/'
const gisco = 'https://ec.europa.eu/eurostat/web/gisco/geodata/statistical-units'
const gb =
  'https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/'
const censusBureau = link(
  'US Census Bureau, Population Division, International Programs Center',
  regionalSources.international,
)
const canada = 'https://www.statcan.gc.ca/en/terms-conditions/open-licence'

export const ghslMethod = link('GHSL · Pesaresi et al. (2024)', 'https://doi.org/10.1080/17538947.2024.2390454')
export const ghslTerms = link('Montgomery et al. · EC Joint Research Centre · GHS-SPAS R2026', regionalSources.jrc)
export const ghslLicence = link('© European Union 1995–2026 · CC BY 4.0', regionalSources.license)
const extra: Record<string, Credit[]> = {
  AND: [
    link('Population data processed and reviewed by Departament d’Estadistica del Govern d’Andorra'),
    link('FAO · GAUL 2025', 'https://data.apps.fao.org/'),
  ],
  ARG: [link('INDEC · 2022 census and provincial boundaries')],
  AUS: [link('Australian Bureau of Statistics · Regional Population by Age and Sex · ASGS 2016', openData)],
  BOL: [
    link(
      'INE · 2024 census via censosbo, Ojeda Copa (2026)',
      'https://cran.r-project.org/web/packages/censosbo/index.html',
    ),
  ],
  BRN: [
    link('Department of Economic Planning and Statistics · 2021 census · GHS-SPAS extract 22 Dec 2026'),
    link('Nadi.BN via Jamil (2024), bruneimap · CC BY 4.0', 'https://doi.org/10.32614/CRAN.package.bruneimap'),
  ],
  CAN: [
    link(
      'Adapted from Statistics Canada, Census division population estimates, 2010, 2015, 2020 and 2022. This does not constitute an endorsement by Statistics Canada of this product.',
      canada,
    ),
    link(
      'Statistics Canada boundaries via von Bergmann, Jacobs & Shkolnik (2025), cancensus 0.5.10',
      'https://cran.r-project.org/package=cancensus',
    ),
  ],
  CHN: [
    link(
      'National Bureau of Statistics of China · Table 1-5, Seventh Population Census',
      'https://www.stats.gov.cn/sj/pcsj/rkpc/7rp/zk/indexce.htm',
    ),
    link('OCHA · HDX boundaries', 'https://data.humdata.org/dataset/cod-ab-chn'),
    link('CC BY 3.0 IGO', igo),
  ],
  GBR: [
    link(
      'Office for National Statistics · Contains public sector information licensed under the Open Government Licence v3.0',
      'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
    ),
  ],
  GUM: [censusBureau],
  HKG: [
    link('Government of the Hong Kong SAR, Census and Statistics Department and DATA.GOV.HK', 'https://data.gov.hk/'),
  ],
  KOR: [link('Statistics Korea · Population and Housing Censuses · NGII National Atlas')],
  KWT: [
    link('Public Authority for Civil Information · 2021'),
    link('OCHA ROMENA · HDX boundaries', 'https://data.humdata.org/dataset/cod-ab-kwt'),
    link('CC BY 3.0 IGO', igo),
  ],
  MCO: [link('Monaco Statistics - Population census 2016')],
  NZL: [
    link(
      'Stats NZ · SA2 2020 (generalised)',
      'https://datafinder.stats.govt.nz/layer/104271-statistical-area-2-2020-generalised/',
    ),
  ],
  OMN: [
    link('National Centre for Statistics and Information · 2020 estimates'),
    link('OCHA · HDX boundaries', 'https://data.humdata.org/dataset/cod-ab-omn'),
    link('CC BY 3.0 IGO', igo),
  ],
  PYF: [link('Source: Insee · INSEE, ISPF - Recensement de la population 2022 · ISPF boundaries')],
  RUS: [link('Rosstat · 2020 Census, enumerated October 2021 · Table 5', 'https://rosstat.gov.ru/opendata')],
  TWN: [
    link(
      'DGBAS · Ministry of Interior, National Land Surveying and Mapping Center · Open Government Data License 1.0',
      'https://data.gov.tw/en/license',
    ),
  ],
  VIR: [censusBureau],
}

export const separateOutlines = ['MCO', 'RUS'] as const
export type SeparateOutline = (typeof separateOutlines)[number]
export type MapOrigin = SeparateOutline | 'spas' | 'nuts' | 'GBR'
export const separateOutline = (id: string): id is SeparateOutline => id === 'MCO' || id === 'RUS'
export const outlineFile = (id: SeparateOutline) => '/atlas/society/boundaries/' + id + '.json'

export function mapOrigin({ id, source }: { id: string; source: string }): MapOrigin | undefined {
  if (separateOutline(id) || id === 'GBR') return id
  if (source.includes('_EUROSTAT_')) return 'nuts'
  if (source.endsWith('.gpkg')) return 'spas'
}

export function outlineCredits(origin: MapOrigin): Credit[] {
  if (origin === 'nuts') return [link('© EuroGeographics for the administrative boundaries', gisco)]
  if (origin === 'GBR')
    return [
      link(
        'Contains OS data © Crown copyright and database right 2026',
        'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
      ),
    ]
  if (!separateOutline(origin)) return []
  const level = origin === 'MCO' ? 'ADM2' : 'ADM1'
  return [
    link('© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright'),
    link(
      'geoBoundaries via Wambacher',
      gb + origin + '/' + level + '/geoBoundaries-' + origin + '-' + level + '-metaData.json',
    ),
    link('ODbL 1.0', 'https://opendatacommons.org/licenses/odbl/1-0/'),
    link('Simplified outlines ↓', outlineFile(origin)),
  ]
}

export function sourceCredits({ id, source }: { id: string; source: string }): Credit[] {
  const program = source.split('_')[2]
  if (program === 'USCB') return [censusBureau]
  if (program === 'EUROSTAT')
    return [
      link(
        'Eurostat · Age bands regrouped by the atlas. Eurostat takes no responsibility for these calculations.',
        'https://ec.europa.eu/eurostat/help/copyright-notice',
      ),
      link('Hernangómez · giscoR', 'https://ropengov.github.io/giscoR/'),
    ]
  if (program?.startsWith('DHS')) return [link('The DHS Program · Regional aggregates', 'https://dhsprogram.com/')]
  if (program?.startsWith('MICS')) return [link('UNICEF · MICS regional aggregates', 'https://mics.unicef.org/')]
  const credits = extra[id] ?? []
  if (program?.startsWith('RED'))
    return [link('National census via CELADE · ECLAC Redatam', 'https://redatam.org/en/home'), ...credits]
  return program === 'GPW' ? [link('CIESIN · GPW v5'), ...credits] : credits
}
