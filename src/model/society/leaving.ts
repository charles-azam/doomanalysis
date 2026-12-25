import { missingColor, type MagnitudeScale } from '../map-scale.ts'

// From the harshest answer of the law to none, in the order of the file. Where practising is what the law
// punishes, leaving is not: that step stands beside the ladder, with a colour of its own.
export const steps = ['death', 'prison', 'civil', 'restricted', 'pursued', 'practising', 'none'] as const
export type Step = (typeof steps)[number]
export type Hand = 'state' | 'group' | 'relatives' | 'others'
export type Direction = 'lighter' | 'harsher' | 'both'
export type Source = { name: string; url: string }
type Told = { text: string; source: string }
export type Survey = {
  // Share of all Muslims asked who favour death for those who leave Islam.
  share: number
  year: number
  where?: string
  // Pew’s two other shares: Muslims who want sharia as law, and those among them who favour this penalty.
  wantSharia: number | null
  amongThem: number | null
  source: string
}
export type Country = {
  iso3: string
  law: Step
  penalty: string
  since: string | null
  disputed?: string
  cases: (Told & { year: number; by: Hand })[]
  protection?: Told
  change?: Told & { year: number; direction: Direction }
  survey?: Survey
  // For the page “Your life”, which does not read them yet.
  life: Told[]
  sources: Source[]
}
export type LeavingFile = {
  about: string
  steps: { id: Step; name: string; meaning: string }[]
  // What the map says of a country without an entry.
  unlisted: { name: string; text: string; source: Source }
  survey: { question: string; note: string; source: string }
  text: { text: string; sources: Source[] }[]
  countries: Country[]
}
export type LeavingView = {
  steps: (LeavingFile['steps'][number] & { count: number })[]
  unlisted: LeavingFile['unlisted']
  text: LeavingFile['text']
  countries: Record<string, Omit<Country, 'life'>>
}

const colors: Record<Step, string> = {
  death: '#131f42',
  prison: '#204976',
  civil: '#18758c',
  restricted: '#35a498',
  pursued: '#90cea4',
  practising: '#c08a4a',
  none: '#e4f0c3',
}
export function stepColor({ step }: { step: Step }): string {
  return colors[step]
}

// The steps beside the map are its key, so the strip under it stays empty.
export const leavingScale: MagnitudeScale = {
  position: (value) => (steps.length - value - 0.5) / steps.length,
  shade: (value) => (value == null ? missingColor : colors[steps[value]]),
  ticks: [],
  unit: '',
  gradient: 'none',
}

export function leavingView({ file }: { file: LeavingFile }): LeavingView {
  return {
    steps: file.steps.map((step) => ({ ...step, count: file.countries.filter(({ law }) => law === step.id).length })),
    unlisted: file.unlisted,
    text: file.text,
    countries: Object.fromEntries(
      file.countries.map((country) => {
        const shown: Partial<Country> = { ...country }
        delete shown.life
        return [country.iso3, shown as Omit<Country, 'life'>] as const
      }),
    ),
  }
}
