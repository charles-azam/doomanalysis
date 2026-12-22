export const drance = { id: 'GHR06043', mw: 900, gwh: 20, url: 'https://www.nant-de-drance.ch/en/the-power-plant' }
export const grandMaison = {
  id: 'GHR02923',
  mw: 1800,
  upper: 140,
  lower: 15,
  url: 'https://www.edf.fr/groupe-edf/agir-en-entreprise-responsable/fondation-et-mecenat-patrimoine-sport/site-edf-grand-maison-hydrelec/amenagement-de-grand-maison',
}

export type ReserveYear = { start: number; gwh: number; eur: number | null; url: string; parts?: number[][] }
export function annualFee({ eur, gwh }: ReserveYear) {
  return eur == null ? undefined : (eur * gwh) / 1000
}
export function waterBalance({ output, pumped }: { output: number; pumped: number }) {
  return { ratio: output / pumped, net: output - pumped, turns: output / drance.gwh }
}
export function scaleStore({ weeklyTwh, peakGw }: { weeklyTwh: number; peakGw: number }) {
  return { energy: (weeklyTwh * 1000) / drance.gwh, power: (Math.max(0, peakGw) * 1000) / drance.mw }
}
// Flag the raw catalogue entry. One energy conversion needs a representative
// operating head. Neither a disputed value nor a maximum is a suitable proxy.
export function unchallengedHead({ id, head }: { id: string; head?: number }) {
  return id === drance.id ? undefined : head
}
export function reserveTerms(gwh: number) {
  return { minMw: gwh * 3, limitGwh: gwh * 0.3 }
}
