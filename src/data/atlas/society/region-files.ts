import { book } from './books.ts'
import { areaOrigin, regionalCaveat } from './regional.ts'
import {
  ghslLicence,
  ghslMethod,
  ghslTerms,
  mapOrigin,
  outlineCredits,
  outlineFile,
  separateOutline,
  sourceCredits,
  type SeparateOutline,
} from './regional-rights.ts'
import type { RegionalBook } from '../../../model/society/regions.ts'

// Keep demographic tables and OpenStreetMap derivatives in independent
// downloads. Both retain identifiers so the browser can join them by area.
export const sheets = book<RegionalBook>({ name: 'regions' })

export function regionFile({ id }: { id: string }) {
  const data = sheets[id]
  if (!data) return {}
  const source = data.sources.at(-1)!
  const region = mapOrigin({ id, source })
  if (!region) return data
  const credit = {
    collection: [ghslTerms, ghslLicence, ghslMethod],
    archive: areaOrigin({ id, source }).download,
    credits: sourceCredits({ id, source }),
    caveat: regionalCaveat[id],
    changes: 'Regrouped ages and selected compatible reference periods.',
  }
  if (!separateOutline(id))
    return {
      ...data,
      credit: { ...credit, boundaries: outlineCredits(region), changes: credit.changes + ' Simplified boundaries.' },
    }
  const areas = data.areas.map(({ id, name, values }) => ({ id, name, values }))
  return { ...data, areas, labels: [], credit: { ...credit, outlines: outlineFile(id) } }
}

export function boundaryFile({ id }: { id: SeparateOutline }) {
  const data = sheets[id]
  return {
    credit: {
      collection: [ghslTerms, ghslLicence, ghslMethod],
      source: areaOrigin({ id, source: data.sources.at(-1)! }).download,
      boundaries: outlineCredits(id),
      license: 'Open Database License 1.0',
      changes: 'Boundaries via CIESIN and GHS-SPAS. Projected and simplified for an 1800 × 1200 SVG viewBox.',
    },
    labels: data.labels,
    areas: data.areas.map(({ id, point, d, tiny }) => ({ id, point, d, tiny })),
  }
}
