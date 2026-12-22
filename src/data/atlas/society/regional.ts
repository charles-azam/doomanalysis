const insee = 'https://www.insee.fr/fr/statistiques/fichier/8721456/'
const us = 'https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/'
const archive = 'https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_SPAS_R2026/V1-0/'
export const regionalSources = {
  insee: 'https://www.insee.fr/fr/statistiques/8721456',
  frenchAge: insee + 'estim-pop-dep-sexe-aq-1975-2026.xlsx',
  frenchBalance: insee + 'evolution-population-dep-2012-2026.xlsx',
  ign: 'https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=ADMINEXPRESS-COG-CARTO-PE.2026:departement&count=130&outputFormat=application%2Fjson&srsName=CRS%3A84',
  census: 'https://www.census.gov/data/tables/time-series/demo/popest/2020s-counties-detail.html',
  usAge: us + 'asrh/cc-est2025-alldata.csv',
  prAge: us + 'asrh/cc-est2025-syasex-72.csv',
  usChange: us + 'totals/co-est2025-alldata.csv',
  usMap: 'https://www.census.gov/geographies/mapping-files/2025/geo/carto-boundary-file.html',
  jrc: 'https://data.jrc.ec.europa.eu/dataset/37cd23da-4a31-44c4-b574-512fea196d34',
  guide: 'https://publications.jrc.ec.europa.eu/repository/bitstream/JRC146309/JRC146309_01.pdf#page=59',
  license: archive + 'copyright.txt',
  open: 'https://www.insee.fr/fr/information/2008466',
  eurostat: 'https://ec.europa.eu/eurostat/databrowser/view/demo_r_pjangrp3/default/table?lang=en',
  international:
    'https://www.census.gov/geographies/mapping-files/time-series/demo/international-programs/subnationalpopulation.html',
}

const agency: Record<string, string> = {
  AUS: 'Australian Bureau of Statistics · SA2 estimates',
  BOL: 'Bolivia · INE census',
  CAN: 'Statistics Canada · Census division estimates',
  CHN: 'National Bureau of Statistics of China · Provincial census',
  GBR: 'Office for National Statistics · Mid-year estimates',
  HKG: 'Hong Kong Census and Statistics Department · Districts',
  KOR: 'Statistics Korea · Population and Housing Census',
  KWT: 'Kuwait · Public Authority for Civil Information',
  NZL: 'Stats NZ · SA2 estimates',
  TWN: 'Taiwan · DGBAS · Population and Housing Census',
}
export const regionalCaveat: Record<string, string> = {
  ARG: 'The source omits the Falklands and the South Atlantic islands named in its coverage notes.',
  BHS: 'Age shares exclude people without a reported age.',
  DMA: 'Age shares exclude people without a reported age.',
  EGY: 'The household survey omitted two frontier governorates.',
  GUM: 'Some block groups have suppressed counts.',
  KOR: 'The source counts suppressed male cells below five at age 100+ as zero.',
  KWT: '4,578 people without a reported area are excluded.',
  MCO: 'GPW modelled single-year ages from the census. Eight districts are shown.',
  NRU: 'The survey file covers only part of the survey weight across the mapped districts.',
  OMN: 'The governorate totals differ slightly from the separately compiled district totals.',
  RUS: '83 federal subjects. The source excludes Crimea and Sevastopol.',
}

export function areaOrigin({ id, source }: { id: string; source: string }) {
  const links = regionalSources
  if (id === 'FRA')
    return {
      name: 'Insee · Department estimates',
      date: '1 January',
      href: links.insee,
      download: links.frenchAge,
    }
  if (id === 'USA' || id === 'PRI')
    return {
      name: 'US Census Bureau · Vintage 2025',
      date: '1 July',
      href: links.census,
      download: id === 'USA' ? links.usAge : links.prAge,
    }
  const program = source.split('_')[2]
  const download = archive + 'GHS_SPAS_' + id + '_R2026.zip'
  if (program === 'EUROSTAT')
    return {
      name: 'Eurostat · NUTS 3',
      date: '1 January',
      href: links.eurostat,
      download,
    }
  if (program === 'USCB')
    return {
      name: 'US Census Bureau · Adjusted estimates',
      date: '',
      href: links.international,
      download,
    }
  const label = program.startsWith('MICS')
    ? 'UNICEF · Multiple Indicator Cluster Survey'
    : program.startsWith('DHS')
      ? 'Demographic and Health Survey'
      : program.startsWith('RED')
        ? 'Redatam · National census'
        : program === 'GPW'
          ? 'CIESIN · GPW v5'
          : (agency[id] ?? 'National statistics office')
  return { name: label, date: id === 'NZL' ? '30 June' : '', href: links.jrc, download }
}
