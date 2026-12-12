import { useState, useEffect, useRef, useMemo, type ReactNode } from 'react'
import { compareURL, lawOrder, replaceChoice, selectionFor } from '../../atlas/perspective.ts'
import type { Measure, Profile, SurveyKey, measureInfo } from '../../atlas/women.ts'
import type { RightQuestion } from '../../atlas/rights.ts'
import { indicatorURL } from '../../atlas/format.ts'
import '../../styles/women.css'

type Props = {
  places: { name: string; iso: string }[]
  initial: Profile[]
  questions: RightQuestion[]
  handbook: string
  download: string
  indicators: typeof measureInfo
  surveyLinks: Record<SurveyKey, string>
  ai: { women: number; men: number; url: string; year: number }
}
const menu = [
  { label: 'Family law', codes: ['IRN', 'TUR', 'EGY'] },
  { label: 'Employment', codes: ['AFG', 'SAU', 'IDN'] },
  { label: 'Household wealth', codes: ['EGY', 'PAK', 'NGA'] },
  { label: 'Work & AI', codes: ['FRA', 'IDN', 'GBR'] },
  { label: 'Conflict', codes: ['UKR', 'SDN', 'COL'] },
]
export function Women({ places, initial, questions, handbook, download, indicators, surveyLinks, ai }: Props) {
  const known = useMemo(() => new Set(places.map((p) => p.iso)), [places])
  const cache = useRef(new Map(initial.map((p) => [p.iso, p])))
  const [items, setItems] = useState(initial)
  const [pending, setPending] = useState(true)
  const [error, setError] = useState(false)
  const [law, setLaw] = useState('')
  const [all, setAll] = useState(false)
  const names = items.map((p) => p.iso)
  const [retry, again] = useState(0)
  useEffect(() => {
    let active = true
    let request = 0
    async function fetchProfile(code: string) {
      const existing = cache.current.get(code)
      if (existing) return existing
      const response = await fetch('/women/' + code + '.json')
      if (!response.ok) throw Error('Missing profile')
      const profile = (await response.json()) as Profile
      if (profile.iso !== code) throw Error('Mismatched profile')
      cache.current.set(code, profile)
      return profile
    }
    function restore() {
      const id = ++request
      const selection = selectionFor({ search: location.search, known })
      setPending(true)
      setError(false)
      Promise.all(selection.map(fetchProfile))
        .then((next) => {
          if (!active || request !== id) return
          const selectedTest = location.hash === '#law' ? (new URLSearchParams(location.search).get('test') ?? '') : ''
          if (lawOrder.includes(selectedTest)) {
            setLaw(selectedTest)
            if (lawOrder.indexOf(selectedTest) >= 8) setAll(true)
          }
          setItems(next)
          setPending(false)
          if (location.hash)
            requestAnimationFrame(() => {
              if (!active || request !== id) return
              const dest = lawOrder.includes(selectedTest) ? 'test-' + selectedTest : location.hash.slice(1)
              document.getElementById(dest)?.scrollIntoView()
            })
        })
        .catch(() => {
          if (active && request === id) {
            setPending(false)
            setError(true)
          }
        })
    }
    queueMicrotask(() => {
      if (active) restore()
    })
    window.addEventListener('popstate', restore)
    window.addEventListener('comparisonchange', restore)
    return () => {
      active = false
      window.removeEventListener('popstate', restore)
      window.removeEventListener('comparisonchange', restore)
    }
  }, [known, retry])
  function change(codes: string[], hash = '') {
    history.pushState(null, '', compareURL(codes) + hash)
    window.dispatchEvent(new Event('comparisonchange'))
  }
  function row(key: string, title: ReactNode, cell: (p: Profile) => ReactNode) {
    return (
      <div key={key} className="her-row">
        <div className="her-question">{title}</div>
        {items.map((p) => (
          <div key={p.iso} className="her-cell">
            <span className="her-country">{p.name} · </span>
            {cell(p) ?? (
              <span className="her-gap" aria-label="No comparable figure">
                —
              </span>
            )}
          </div>
        ))}
      </div>
    )
  }
  function criterion(id: string) {
    const q = questions.find((q) => q.id === id)!
    const open = id === law
    const toggle = () => setLaw(open ? '' : id)
    return (
      <div key={id} className="law-row" id={'test-' + id}>
        {row(
          id,
          <button onClick={toggle} aria-expanded={open}>
            {q.label} <span>{open ? '−' : '+'}</span>
          </button>,
          (p) => {
            const answer = p.laws?.[id]?.value
            return answer == null ? null : (
              <button
                onClick={toggle}
                aria-label={p.name + ' · ' + q.label + ' · ' + (answer ? 'Yes' : 'No') + ' · Source'}
                aria-expanded={open}
                className={answer ? 'meets' : 'fails'}
              >
                {answer ? 'Yes' : 'No'}
              </button>
            )
          },
        )}
        {open && (
          <div className="basis">
            <b>{q.question}</b>
            {items.map((p) => {
              const a = p.laws?.[id]
              return (
                <p key={p.iso}>
                  <b>{p.name}</b> ·{' '}
                  {a ? (
                    <>
                      {a.basis}{' '}
                      <a href={download}>
                        WBL · {q.sheet} · {a.cell} / {a.basisCell} ↓
                      </a>
                    </>
                  ) : (
                    'No WBL record for this place.'
                  )}
                </p>
              )
            })}
            <a href={handbook}>World Bank methodology ↗</a>
          </div>
        )}
      </div>
    )
  }
  function metric(id: Measure, label?: string) {
    const info = indicators[id]
    return row(
      id,
      <a href={indicatorURL(id)}>
        {label ?? info.name} <small>{info.unit} · World Bank ↗</small>
      </a>,
      (p) => {
        const r = p.record[id]
        if (!r) return null
        return (
          <a
            href={p.url + '?indicator=' + id + '&year=' + r.y}
            title={p.name + ' · ' + r.v.toLocaleString('en-US', { maximumSignificantDigits: 10 }) + ' ' + info.unit}
          >
            <b>{r.display}</b>
            <small>{r.y}</small>
            {info.unit.startsWith('%') && r.v >= 0 && r.v <= 100 && (
              <i className="measure-track">
                <i style={{ width: r.v + '%' }} />
              </i>
            )}
          </a>
        )
      },
    )
  }
  function survey(key: SurveyKey, label: string, scope: string) {
    return row(
      'survey-' + key,
      <a href={surveyLinks[key]}>
        {label}
        <small>{scope} · UNICEF ↓</small>
      </a>,
      (p) => {
        const s = p.surveys[key]
        return s ? (
          <div className="survey-cell">
            <b>{s.values[2]}%</b>
            <small>{s.year} · Middle fifth</small>
            <i className="measure-track">
              <i style={{ width: s.values[2] + '%' }} />
            </i>
            {key === 'cm' && s.note.includes('formal marriages only') && <small>Formal marriages only</small>}
            {key === 'fgm' && s.note.includes('who have heard of FGM') && <small>Only those aware of FGM</small>}
            <details>
              <summary>{s.note ? 'Survey limits & all fifths' : 'All wealth fifths'}</summary>
              {s.values.map((v, i) => (
                <div className="wealth-row" key={i}>
                  <span>{['Lowest', '2nd', 'Middle', '4th', 'Highest'][i]}</span>
                  <b>{v === null ? '—' : v + '%'}</b>
                </div>
              ))}
              <small>
                {s.source} · {s.status}
              </small>
              {s.middleSample !== null && <small>Middle fifth · Unweighted n = {s.middleSample.toLocaleString('en-US')}</small>}
              {s.note && <small>{s.note}</small>}
            </details>
          </div>
        ) : null
      },
    )
  }
  function politics(field: 'religion' | 'polarization', title: string) {
    return row(
      field,
      <a href="/conflict/#sources">
        {title}
        <small>V-Dem · 2025 · 68% interval ↗</small>
      </a>,
      (p) => {
        const value = p[field]
        if (!value) return null
        return (
          <a href={'/conflict/#' + p.iso}>
            <b>{value.v.toFixed(2)}</b>
            <small>
              {value.range?.map((n) => n.toFixed(2)).join(' to ')} · n={value.n}
            </small>
          </a>
        )
      },
    )
  }
  function violence(key: 'civil' | 'communal' | 'interstate' | 'civilians' | 'groups', label: string) {
    return row(
      key,
      <a href="/struggles/#sources">
        {label}
        <small>Direct deaths · 2025 · UCDP ↗</small>
      </a>,
      (p) => {
        const r = p.violence?.[key]
        if (!r) return null
        return (
          <a href={r.url}>
            <b>{r.deaths.toLocaleString('en-US')}</b>
            {r.range && <small>{r.range.map((n) => n.toLocaleString('en-US')).join('–')}</small>}
            {r.pair && <small>{r.pair} ↗</small>}
          </a>
        )
      },
    )
  }
  return (
    <div className="women-compare">
      <div className="her-presets">
        {menu.map((m, i) => (
          <button key={m.label} onClick={() => change(m.codes, '#' + ['law', 'law', 'survey', 'ai', 'internal'][i])}>
            {m.label} ↗
          </button>
        ))}
      </div>
      {error && (
        <div role="alert">
          Couldn’t load the comparison.{' '}
          <button className="link" onClick={() => again((x) => x + 1)}>
            Retry
          </button>
        </div>
      )}
      <div className="country-comparison" aria-busy={pending} hidden={error}>
        <div className="her-row her-pickers">
          <strong>{pending ? 'Loading places…' : 'Compare countries'}</strong>
          {items.map((p, i) => (
            <div key={i}>
              <select
                aria-label={'Country ' + (i + 1)}
                value={p.iso}
                disabled={pending}
                onChange={(e) => change(replaceChoice({ codes: names, index: i, iso: e.target.value }))}
              >
                {places.map((l) => (
                  <option key={l.iso} value={l.iso}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <div className="her-sections">
          <section id="law">
            <h2>Does the law give her equal rights?</h2>
            <p>
              World Bank · Women, Business and the Law 2026 · Law as of 1 October 2025. Select an answer for the legal basis. A “No” on
              employment can mean an extra condition or financial penalty.
            </p>
            {lawOrder.slice(0, all ? lawOrder.length : 8).map(criterion)}
            <button className="expand-laws" onClick={() => setAll(!all)}>
              {all ? 'Show fewer tests ↑' : 'Show all 15 legal tests ↓'}
            </button>
            <p>
              WBL uses a standard case in the main business city. Where laws differ by group it uses the most populous group. Enforcement
              and personal circumstances vary. <a href={handbook + '#page=12'}>Scope ↗</a>
            </p>
            {names.includes('AFG') && (
              <aside>
                <b>Afghanistan</b> · “Girls have been barred from formal education beyond grade six since September 2021, and women from
                universities since December 2022.”{' '}
                <a href="https://www.unicef.org/press-releases/more-26-million-girls-afghanistan-have-been-denied-secondary-education-2021">
                  UNICEF · 14 August 2026 ↗
                </a>
              </aside>
            )}
          </section>
          <section id="survey">
            <h2>Middle fifth by household wealth</h2>
            <p>
              Each survey ranks participants by household wealth within that country. The middle fifth is a proxy for relative living
              standards. Surveys cover different ages, places and years. Select a figure’s breakdown to inspect the fieldwork and
              exclusions.
            </p>
            {survey('cm', 'Married or in a union before 18', 'Women aged 20–24')}
            {survey('fgm', 'Female genital mutilation', 'Girls and women aged 15–49')}
            {survey('birth', 'Skilled attendance at delivery', 'Deliveries to women aged 15–49')}
            <p>
              Survey year marks the end of fieldwork. Childhood experiences may predate it by decades. Low-reliability values are omitted. A
              dash means no usable breakdown. Wealth was recorded at interview and may have changed since childhood.
            </p>
          </section>
          <section id="safety">
            <h2>Health, safety and autonomy</h2>
            <p>From here on, figures describe the population named in each row across income groups. Each observation opens its history.</p>
            {metric('partner_violence', 'Physical or sexual partner violence in the past year · Ever-partnered women 15–49')}
            {metric('reproductive_autonomy', 'Can refuse sex and decide on contraception and health care · Women 15–49 in a union')}
            {metric(
              'household_decisions',
              'Final say alone or jointly on health care, major purchases and family visits · Married women 15–49',
            )}
            {metric('child_marriage')}
            {metric('fgm', 'Female genital mutilation · Ages 15–49')}
            {metric('maternal_mortality')}
            {metric('female_life_expectancy')}
            <p>Surveys may miss violence. Coverage of genital cutting is selective. Missing figures cannot establish absence.</p>
          </section>
          <section id="work">
            <h2>Working life and household costs</h2>
            {metric('female_labor')}
            {metric('female_unemployment')}
            {metric('unpaid_care', 'Unpaid domestic and care work by women')}
            {metric('female_literacy')}
            {metric('parliament')}
            {metric('consumption')}
            {metric('out_of_pocket')}
            {metric('inflation')}
          </section>
          <section id="religion">
            <h2>Religion and freedom of belief</h2>
            {row(
              'affiliation',
              <>
                Largest religious affiliation group<small>Pew Research Center · 2020 snapshot</small>
              </>,
              (p) =>
                p.affiliation && (
                  <a href={p.affiliation.url}>
                    <strong>
                      {p.affiliation.label} · {p.affiliation.share}
                    </strong>
                    <small>
                      {p.affiliation.majority ? 'Majority' : 'Largest group'} · p. {p.affiliation.page} ↗
                    </small>
                  </a>
                ),
            )}
            {politics('religion', 'Freedom to choose and practise a religion')}
            <p>
              Affiliation describes a population. It cannot establish a legal restriction or explain an individual’s experience. V-Dem
              reports an expert estimate on a relative scale. Higher means more freedom.
            </p>
          </section>
          <section id="migration">
            <h2>Migration and displacement</h2>
            {metric('migrants', 'International migrants as a share of residents')}
            {metric('refugees_hosted')}
            {metric('refugees_abroad')}
            {metric('displaced')}
            {metric('remittances_in')}
            <p>Migrant stock includes refugees. The categories overlap.</p>
          </section>
          <section id="energy">
            <h2>Energy at home</h2>
            {metric('electricity_access')}
            {metric('clean_cooking')}
            {metric('electricity_per_capita')}
            {metric('energy_per_capita')}
            <p>
              <a href="/balance/electricity/">Generation and demand ↗</a> · <a href="/chains/oil/">Oil supply chain ↗</a> ·{' '}
              <a href="/chains/solar/">Solar panels ↗</a>
            </p>
          </section>
          <section id="food">
            <h2>Food production and access</h2>
            {metric('cereal_production')}
            {metric('cereal_yield')}
            {metric('severe_food_insecurity')}
            <p>
              <a href="/balance/wheat/">Wheat production, imports and use ↗</a> · <a href="/reserves/">Grain reserves ↗</a>
            </p>
          </section>
          <section id="ai">
            <h2>AI and the work people do</h2>
            <p>
              Share of employment in occupations with tasks exposed to generative AI. All four ILO gradients. The year identifies the job
              mix. Task exposure alone cannot predict job loss.
            </p>
            {(['women', 'men'] as const).map((sex) =>
              row(
                'ai-' + sex,
                <>
                  {sex === 'women' ? 'Women' : 'Men'} in exposed occupations<small>Share of {sex}’s employment · ILO</small>
                </>,
                (p) =>
                  p.exposure && (
                    <a href={p.exposure.url}>
                      <b>{p.exposure[sex]}%</b>
                      <small>{p.exposure.year} · Fig. 6 ↗</small>
                      <i className="measure-track">
                        <i style={{ width: p.exposure[sex] + '%' }} />
                      </i>
                    </a>
                  ),
              ),
            )}
            <p>
              <a href={ai.url}>
                World · ILO {ai.year} study · {ai.women}% of women’s jobs and {ai.men}% of men’s jobs ↗
              </a>{' '}
              · <a href="/chains/ai/">From chips to data centres ↗</a>
            </p>
          </section>
          <section id="industry">
            <h2>Industry and trade</h2>
            {metric('manufacturing')}
            {metric('industry')}
            {metric('internet')}
            {row(
              'chips',
              <>
                Integrated circuit imports<small>All uses · Current US$ · BACI HS 8542</small>
              </>,
              (p) =>
                p.chipImports && (
                  <a href={'/goods/8542/#imports-' + p.iso}>
                    <b>{p.chipImports.label}</b>
                    <small>{p.chipImports.year} · Provisional</small>
                  </a>
                ),
            )}
            <p>Manufacturing is part of industry. Chip imports include components for many uses besides AI.</p>
          </section>
          <section id="internal">
            <h2>Internal struggles</h2>
            {politics('polarization', 'Political polarization')}
            {violence('civil', 'Internal state conflict, including with foreign troops')}
            {violence('groups', 'All non-state fighting')}
            {violence('communal', 'Of which, fighting between communities')}
            <p>
              Higher V-Dem values mean more polarization. UCDP counts deaths where fighting occurs. Each named pair has the largest best
              estimate in that cell. Ranges sum available low and high counts only where complete. A named party does not represent everyone
              in a community.
            </p>
          </section>
          <section id="war">
            <h2>War and attacks on civilians</h2>
            {violence('interstate', 'Fighting between states')}
            {violence('civilians', 'Targeted attacks on civilians')}
            <p>
              Zero means no deaths in UCDP’s selected best estimate for that category and place. UCDP combines Israel and the Palestinian
              territories, so neither receives a separate value here. <a href="/struggles/#sources">Coverage and definitions ↗</a>
            </p>
          </section>
          <div className="her-footer">
            {row('more', 'Country dossiers', (p) => (
              <a href={p.url}>{p.name} ↗</a>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
