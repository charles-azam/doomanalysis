import type { WikiSource } from './chain.ts'

/** What the map and the links to Wikipedia share: a country on the map, a dot on the globe, and the address of a pinned revision. */
export type MapPlace = { iso3: string; numeric: string; name: string; point: [number, number] }
/** A dot on the globe: a country (its ISO numeric code), where to put the dot, and what to write beside it. */
export type WorldMark = { place: string; point: [number, number]; share: number | null; label: string; pulse?: boolean }

export const revisionUrl = ({ source }: { source: WikiSource }): string => `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(source.article.replace(/ /g, '_'))}&oldid=${source.revision}`
