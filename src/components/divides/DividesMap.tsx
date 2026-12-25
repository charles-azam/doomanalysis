import { useEffect } from 'react'
import { rungColors, rungLabels, trendArrows, type CountryRow } from '../../model/century/divides.ts'
import { missingColor, type MagnitudeScale } from '../../model/map-scale.ts'
import { AtlasMap } from '../AtlasMap.tsx'
import { useCountry } from './useCountry.ts'

export type DividesMark = Pick<CountryRow, 'iso3' | 'name' | 'href' | 'title' | 'rung' | 'trend'> & {
  numeric: string
  point?: [number, number]
}
// The six rungs beside the map are its key, so the strip under it stays empty.
const scale: MagnitudeScale = {
  position: (value) => (value + 0.5) / rungColors.length,
  shade: (value) => (value == null ? missingColor : rungColors[value]),
  ticks: [],
  unit: '',
  gradient: 'none',
}
export function DividesMap({ marks }: { marks: DividesMark[] }) {
  const id = useCountry()
  // The table under the map is static, so its row is marked here.
  useEffect(() => {
    if (id) document.getElementById('row-' + id)?.classList.add('selected')
  }, [id])
  const chosen = marks.find((mark) => mark.iso3 === id)
  return (
    <>
      <AtlasMap
        title="How far the hottest divide of each country has gone"
        marks={marks.map(({ iso3, name, numeric, point, title, rung, trend }) => ({
          id: iso3,
          name,
          numeric,
          point,
          value: rung,
          label: rungLabels[rung] + ' ' + trendArrows[trend],
          detail: title,
        }))}
        chosen={chosen ? id : ''}
        onPick={(next) => location.assign(marks.find((mark) => mark.iso3 === next)!.href)}
        scale={scale}
        interactive
      />
      {chosen && (
        <p className="dv-chosen">
          <a href={chosen.href}>
            <b>{chosen.name}</b> · {chosen.title} →
          </a>
        </p>
      )}
    </>
  )
}
