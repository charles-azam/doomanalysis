import { useMemo } from 'react'
import type { Place } from '../../model/atlas-sections.ts'
import { exposureFromQuery, exposureLayer } from '../../model/earth/exposure.ts'
import type { FieldLayer } from '../../model/earth/field.ts'
import { weatherLayer } from '../../model/earth/weather.ts'
import type { WorldMeasure } from '../../model/world-start.ts'
import FieldMap from './FieldMap.tsx'

export type FieldChapter = 'climate' | 'exposure'
const layers: Record<FieldChapter, (keep: Record<string, string>) => FieldLayer> = {
  climate: () => weatherLayer({ key: 'pre', era: '91' }),
  exposure: (keep) => exposureLayer(exposureFromQuery(new URLSearchParams(keep))),
}
/** The first map of a chapter about the ground itself, without a pin, for a page that no country was chosen for. */
export default function WorldField({
  chapter,
  measure,
  countries,
  choose,
}: {
  chapter: FieldChapter
  measure: WorldMeasure
  countries: Place[]
  choose: (id: string) => void
}) {
  const layer = useMemo(() => layers[chapter](measure.keep ?? {}), [chapter, measure])
  return <FieldMap id="" layer={layer} countries={countries} choose={choose} />
}
