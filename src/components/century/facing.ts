import { geoDistance } from 'd3-geo'

/** A country on the globe, in the order of the engine. */
export type Spot = { iso3: string; numeric: string; name: string; point: [number, number] }

/** The turn of the globe that shows the most of what differs: the best of the countries themselves as the middle of the view. */
export function facing({ spots, weights, places }: { spots: Spot[]; weights: number[]; places: string[] }): [number, number] {
  const home = spots.find((spot) => spot.iso3 === places[0])?.point ?? [15, 15]
  let best: [number, number] = home, most = 0
  for (const middle of spots) {
    let seen = 0
    spots.forEach((spot, i) => { if (weights[i] > 0) seen += weights[i] * Math.max(0, Math.cos(geoDistance(middle.point, spot.point))) })
    if (seen > most) { most = seen; best = middle.point }
  }
  return [-best[0], -best[1] * 0.7]
}

/** How many countries stand in another grade in the two histories, and whether that is too many to outline. */
export const regraded = ({ here, there }: { here: string; there: string }): number => [...here].filter((grade, i) => grade !== there[i]).length
export const crowded = ({ here, there }: { here: string; there: string }): boolean => regraded({ here: here, there: there }) > here.length / 3
