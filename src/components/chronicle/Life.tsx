import { womenURL, featuredTests, lawURL } from '../../atlas/perspective.ts'
import type { snapshots } from '../../atlas/women.ts'
const topics = [
  ['energy', 'Energy', 'Access to electricity'],
  ['religion', 'Religion', 'Largest affiliation group'],
  ['migration', 'Migration', 'International migrants · % of residents'],
  ['ai', 'AI', 'Women’s jobs exposed to generative AI'],
  ['industry', 'Industry', 'Manufacturing · % of GDP'],
  ['food', 'Food production', 'Cereals · tonnes'],
  ['internal', 'Internal struggles', 'Deaths in internal state conflicts'],
  ['war', 'War', 'Deaths in fighting between states'],
] as const
const labels = ['Get a job', 'Travel abroad', 'Obtain a divorce judgment', 'Inherit as a daughter']
export function Life({
  iso,
  place,
  summary,
  pause,
}: {
  iso: string
  place: string
  summary: (typeof snapshots)[string]
  pause: () => void
}) {
  return (
    <section className="life-view" aria-label="Country observations" onPointerDown={pause} onFocus={pause} onPointerEnter={pause}>
      <header>
        <h2>
          <a href={womenURL({ iso })}>A woman’s life in {place} ↗</a>
        </h2>
        <a className="life-compare" href={womenURL({ iso })}>
          Compare countries →
        </a>
      </header>
      <div className="life-laws">
        <a href={womenURL({ iso, section: 'law' })}>
          Equal legal rights? <small>World Bank · Oct 2025</small>
        </a>
        {summary.law.map((v, i) => (
          <a key={i} href={lawURL({ iso, test: featuredTests[i] })}>
            {labels[i]} <b data-answer={String(v)}>{v === null ? '—' : v ? 'Yes' : 'No'}</b>
          </a>
        ))}
      </div>
      <div className="life-facts">
        {topics.map(([section, label, scope]) => {
          const point = summary[section]
          return (
            <a key={section} href={womenURL({ iso, section })}>
              <strong>{label} ↗</strong>
              <div>
                <b>{point?.[0] ?? '—'}</b> {point?.[1]}
              </div>
              <small>{scope}</small>
            </a>
          )
        })}
      </div>
      <div className="life-scope">
        National figures · A dash means no comparable data ·{' '}
        <a href={womenURL({ iso, section: 'survey' })}>Middle fifth by household wealth ↗</a>
      </div>
    </section>
  )
}
