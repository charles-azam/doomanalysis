export const sections = [
  ['law', 'Legal rights'],
  ['survey', 'Wealth & health'],
  ['safety', 'Safety'],
  ['work', 'Work & money'],
  ['religion', 'Religion'],
  ['migration', 'Migration'],
  ['energy', 'Energy'],
  ['food', 'Food production'],
  ['ai', 'AI'],
  ['industry', 'Industry'],
  ['internal', 'Internal struggles'],
  ['war', 'War'],
] as const
export const lawOrder = [
  'job',
  'residence',
  'abroad',
  'divorce',
  'inheritance',
  'obedience_free',
  'domestic_violence',
  'marital_rape',
  'protection_order',
  'spouse_inheritance',
  'equal_pay',
  'pregnancy',
  'passport',
  'domestic_travel',
  'bank_account',
]
export const featuredTests = ['job', 'abroad', 'divorce', 'inheritance'] as const
export function lawURL({ iso, test }: { iso: string; test: string }) {
  return '/women/?country=' + iso + '&test=' + test + '#law'
}
export const fields = ['country', 'compare', 'third']
export function selectionFor({ search, known }: { search: string; known: Set<string> }) {
  const params = new URLSearchParams(search)
  const requested = fields.map((k) => params.get(k)?.toUpperCase() ?? '')
  const choices = [...new Set([...requested, 'EGY', 'IDN', 'FRA', 'TUR', 'IRN', 'USA'].filter((k) => known.has(k)))]
  return choices.slice(0, 3)
}
export function womenURL({ iso, section = '' }: { iso: string; section?: string }) {
  return '/women/?country=' + iso + (section ? '#' + section : '')
}
export function compareURL(codes: string[]) {
  return '/women/?' + new URLSearchParams(codes.map((code, i) => [fields[i], code]))
}
export function replaceChoice({ codes, index, iso }: { codes: string[]; index: number; iso: string }) {
  const result = codes.slice()
  const previous = codes.indexOf(iso)
  if (previous >= 0) result[previous] = codes[index]
  result[index] = iso
  return result
}
