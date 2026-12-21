import type { FieldLayer } from './field.ts'
export const geodata = 'https://data.fao.org/catalog/dataset/'
const bucket = 'https://storage.googleapis.com/fao-gismgr-gaez-v5-data/DATA/GAEZ-V5/MAPSET/'
export const faoterms = { label: 'FAO database terms', href: 'https://www.fao.org/contact-us/terms/db-terms-of-use/en' }
export const by4 = { label: 'CC BY 4.0', href: 'https://creativecommons.org/licenses/by/4.0/' }
export const coverNames = { LC01: 'Built-up land', LC02: 'Cropland', LC04: 'Tree cover' }
export type CoverCode = keyof typeof coverNames
export function coverLayer(code: CoverCode): FieldLayer {
  const colors =
    code === 'LC01'
      ? ['#f5f1e8', '#ede0bb', '#ddbc7c', '#da944c', '#c56434', '#8b331e', '#4c221e']
      : code === 'LC02'
        ? ['#faf6e9', '#efe2ac', '#dfc574', '#b3bc6a', '#7f9c51', '#4a7434', '#244523']
        : ['#f5f2e8', '#e5e9c7', '#c2d5a5', '#89b17b', '#4a9367', '#26664d', '#103e39']
  return {
    title: coverNames[code],
    detail: 'Circa 2020 · Share of each 5′ cell · %',
    width: 4320,
    clipToLand: true,
    url: '/atlas/earth/land/' + code + '.bin',
    decode: (v) => v / 10,
    unit: '%',
    terrain: true,
    stops: [0, 1, 5, 20, 40, 70, 100].map((n, i) => [n, colors[i]]),
    credit: [
      { label: 'FAO & IIASA · GAEZ v5', href: geodata + '190bdbf3-dd66-4515-a466-471661808612' },
      { label: 'Source grid · 30″', href: bucket + 'LR-LCC/GAEZ-V5.LR-LCC.' + code + '.tif' },
      by4,
    ],
    note: 'Area-weighted to 5′.',
  }
}
