import { useRanking } from '../useRanking.tsx'
import { published } from '../../model/atlas-sections.ts'
import { figure } from '../../model/society/figures.ts'
import {
  homeLabel,
  homeSources as urls,
  homeValue,
  originLink,
  partnerMeasures,
  type Households,
  type HouseView,
} from '../../model/society/households.ts'
import { useData, useQuery, updateQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import TableScroll from './TableScroll.tsx'
import './households.css'

type SurveyRow = { code: string; label: string; values: (number | null)[]; order?: number }
type Props = { view: HouseView }
const percent = (value: number | null) => figure({ value, decimals: 1, suffix: '%' })
const union = (index: number) => urls.partners + '#figure' + (index < 2 ? 1 : 2)
const unionUrls = [0, 1, 2, 3].map(union)
const generations = urls.generations + '#figure2_div_radio_graphique'
const grandparents = urls.generations + '#figure3_div_radio_graphique'
const language = urls.languages + '#figure2'
const metrics = Object.entries(partnerMeasures)
const setOrigin = (homeOrigin: string) => updateQuery({ homeOrigin, homeBand: null, homeLanguage: null })
const ageHeadings = ['1st', '2nd', '3rd']

function Survey({
  title,
  subject,
  headings,
  rows,
  groupNames,
  href,
  active,
  choose,
  maxima,
}: {
  title: string
  subject: string
  headings: string[]
  rows: SurveyRow[]
  groupNames?: string[]
  href: string | string[] | ((row: SurveyRow) => string)
  active?: string
  choose?: (code: string) => void
  maxima?: number[]
}) {
  const rank = useRanking('print')
  const ordered = rank.sort(rows, {
    label: (r) => r.order ?? r.label,
    ...Object.fromEntries(headings.map((_, i) => [String(i), (r: SurveyRow) => r.values[i]])),
  })
  return (
    <TableScroll label={title} className="scroll community-list home-grid">
      <table aria-label={title}>
        <thead>
          {groupNames && (
            <tr className="home-col-groups">
              <td />
              {groupNames.map((s) => (
                <th colSpan={2} scope="colgroup" key={s}>
                  {s}
                </th>
              ))}
            </tr>
          )}
          <tr>
            <th>{rank.heading('label', subject, true)}</th>
            {headings.map((h, i) => (
              <th key={i}>{rank.heading(String(i), h)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ordered.map((r) => (
            <tr key={r.code} className={r.code === active ? 'selected' : ''}>
              <th scope="row">
                {choose ? (
                  <button
                    type="button"
                    className="census-term"
                    onClick={() => choose(r.code)}
                    aria-pressed={r.code === active}
                  >
                    {r.label}
                  </button>
                ) : (
                  r.label
                )}
              </th>
              {r.values.map((v, i) => {
                const url = typeof href === 'string' ? href : Array.isArray(href) ? href[i] : href(r)
                return (
                  <td key={i} className="census-pct">
                    {v === null ? (
                      '—'
                    ) : (
                      <>
                        <i
                          aria-hidden="true"
                          style={{ width: Math.min(100, (v * 100) / (maxima?.[i] ?? 100)) + '%' }}
                        />
                        <a
                          title={
                            r.label + ' · ' + (groupNames ? groupNames[Math.floor(i / 2)] + ' · ' : '') + headings[i]
                          }
                          href={url}
                        >
                          {percent(v)}
                        </a>
                      </>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  )
}

function Partners({ view }: Props) {
  const { origin, measure, metric, profile, pairs } = view
  return (
    <>
      <div className="community-options home-filters">
        <select aria-label="Partner survey origin" value={origin} onChange={(e) => setOrigin(e.target.value)}>
          {view.origins.map((k) => (
            <option key={k} value={k}>
              {homeLabel(k)}
            </option>
          ))}
        </select>
        <select
          aria-label="Partner status"
          value={measure}
          onChange={(e) => updateQuery({ homeMatch: e.target.value })}
        >
          {metrics.map(([key, m]) => (
            <option key={key} value={key}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
      <p className="soc-caption">
        <a href={urls.partners}>Insee Labour Force Survey</a> · 2019–20 · People living as a couple in private
        households · France excluding Mayotte
      </p>
      {view.unmatched && (
        <p className="soc-caption">
          The partner survey has no separate figure for the selected population group. The chart shows all origins.
        </p>
      )}
      <div className="case-columns home-main">
        <div>
          <h3>
            {homeLabel(origin)} · {metric.label}
          </h3>
          <figure className="home-bars" aria-label={'People with this partner profile · ' + homeLabel(origin)}>
            {profile.map(({ id, subject, selected }) => (
              <a key={id} href={union(id)}>
                <span>{subject}</span>
                <i>
                  <i style={{ width: selected + '%' }} />
                </i>
                <b>{percent(selected)}</b>
              </a>
            ))}
            <figcaption>
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </figcaption>
          </figure>
          <p className="soc-caption">
            The parent rows cover people born in France. A same-country partner can be an immigrant or a France-born
            person with an immigrant parent.
          </p>
          <Survey
            title="Partner status in France"
            subject="Respondent"
            headings={['Immigrant', '2nd gen.', 'Neither']}
            href={(r) => union(Number(r.code))}
            rows={profile.map((r) => ({
              code: String(r.id),
              label: r.subject,
              values: [r.row[2], r.row[1], r.row[0]],
            }))}
          />
          <p className="soc-caption">
            Partner status · “2nd gen.” means born in France with at least one immigrant parent. “Neither” can include
            people with immigrant grandparents.
          </p>
        </div>
        <div>
          <h3>{metric.label} · All origins</h3>
          <Survey
            title="Partner status by each respondent’s origin"
            subject="Origin"
            headings={['Men', 'Women', 'Two', 'One']}
            rows={pairs}
            active={origin}
            choose={setOrigin}
            href={unionUrls}
            groupNames={['Immigrants', 'Immigrant parents']}
          />
          <p className="soc-caption">
            Each percentage uses the people in its row and column. The published regions contain some of the countries
            listed separately.
          </p>
        </div>
      </div>
    </>
  )
}

function Languages({ view }: Props) {
  const { language: code, languageOptions, childhood, adult, origin } = view
  const detail = useQuery().get('homeSkill') === 'skills'
  const listed = adult.some((row) => row.code === code)
  return (
    <details className="soc-notes" id="home-language">
      <summary>Languages at home · Parents, partners and children</summary>
      <p>
        <a href={urls.languages}>INED & Insee · TeO2</a> · 2019–20 · France-born adults aged 18–59 with immigrant
        parents in private households in metropolitan France
      </p>
      <div className="case-columns">
        <div>
          <div className="soc-row">
            <h3>Parents’ languages during childhood</h3>
            <select
              aria-label="Family language survey origin"
              value={code}
              onChange={(e) => updateQuery({ homeLanguage: e.target.value })}
            >
              {languageOptions.map((s) => (
                <option key={s} value={s}>
                  {homeLabel(s)}
                </option>
              ))}
            </select>
          </div>
          {code !== origin && !languageOptions.includes(origin) && (
            <p>TeO2 has no separate line here for {homeLabel(origin)}.</p>
          )}
          <Survey
            title="Family languages during childhood"
            subject="Immigrant parents"
            headings={['French only', 'French + other', 'No French']}
            rows={childhood}
            href={urls.languages + '#figure1'}
          />
          <p>
            “Two” includes cases with only one known parent who was an immigrant. Respondents can report multiple
            languages.
          </p>
          <p>
            The adult table covers people whose parents spoke another language at home, whether or not they also spoke
            French. It follows the most used language other than French in childhood.
          </p>
        </div>
        <div>
          <div className="soc-row">
            <h3>Family language in adult life</h3>
            <select
              aria-label="Adult family language measure"
              value={detail ? 'skills' : 'use'}
              onChange={(e) => updateQuery({ homeSkill: e.target.value })}
            >
              <option value="use">Spoken at home</option>
              <option value="skills">Very good command</option>
            </select>
          </div>
          <Survey
            key={String(detail)}
            title="Adult use of a family language"
            subject="Parents’ origin"
            headings={detail ? ['Oral only', 'All four'] : ['With partner', 'With children']}
            active={listed ? code : undefined}
            href={language}
            rows={adult.map((r) => ({ ...r, values: detail ? r.values.slice(1, 3) : r.values.slice(4) }))}
          />
          <p>
            {detail ? (
              <>
                Oral covers speaking and comprehension. All four also includes reading and writing. These are separate
                categories in the survey.
              </>
            ) : (
              <>
                The partner column covers people living as a couple. The children column covers parents.{' '}
                <a href={language}>Insee’s overall rate with children</a> exceeds both parent-group rates, so that total
                is omitted.
              </>
            )}
          </p>
          <p>
            A dash marks insufficient sample or an omitted result. Country groups and parental counts are separate
            breakdowns.
          </p>
        </div>
      </div>
    </details>
  )
}

function ByAge({ view }: Props) {
  const { ageRows, age, ageLabel, areaRows, band } = view
  const chooseAge = (homeAge: string) => updateQuery({ homeAge })
  const chooseBand = (homeBand: string) => updateQuery({ homeBand })
  return (
    <details className="soc-notes" id="home-generations">
      <summary>Family origins across three generations · Population by age</summary>
      <p>
        <a href={generations}>Insee · Figures 2a–2c</a> · 2019–20 · Share of everyone of that age in private households
        in metropolitan France. All age groups were surveyed in the same period.
      </p>
      <div className="case-columns">
        <div>
          <div className="soc-row">
            <h3>Origin by age</h3>
            <select aria-label="Age profile origin" value={band} onChange={(e) => chooseBand(e.target.value)}>
              {areaRows.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <Survey
            subject="Age"
            title="Generations by age"
            headings={ageHeadings}
            href={generations}
            active={age}
            choose={chooseAge}
            rows={[...ageRows.slice(16), ...ageRows.slice(0, 16)].map((r) => ({ ...r, code: r.bucket }))}
            maxima={[25, 25, 25]}
          />
          <p>
            Combined age bands overlap. Bars run from 0 to 25% in both tables. Insee has no third-generation estimate
            from age 60.
          </p>
        </div>
        <div>
          <div className="soc-row">
            <h3>Age group by origin</h3>
            <select aria-label="Age group for family origins" value={age} onChange={(e) => chooseAge(e.target.value)}>
              {ageRows.map((r) => (
                <option key={r.bucket} value={r.bucket}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <Survey
            subject="Origin"
            title={'Generations at ages ' + ageLabel}
            headings={ageHeadings}
            href={generations}
            rows={areaRows}
            active={band}
            choose={chooseBand}
            maxima={[25, 25, 25]}
          />
          <p>
            1st · Immigrants. 2nd · Born in France with at least one immigrant parent. 3rd · Born in France with an
            immigrant grandparent and no immigrant parent.
          </p>
        </div>
      </div>
      <p>
        The survey assigns one country of origin, using the father’s side when both parents qualify. Unknowns enter the
        rest of the world. The Labour Force Survey covers the first two generations and third-generation children. TeO2
        covers third-generation adults aged 18–59.
      </p>
      <details className="soc-notes">
        <summary>All grandparents’ origins · Multiple answers</summary>
        <div className="case-columns">
          <div>
            <h3>At least one grandparent from each origin</h3>
            <Survey
              subject="Origin"
              title="Third generation by grandparents’ countries"
              headings={['Ages 0–17', 'Ages 18–59']}
              href={grandparents}
              rows={view.grandparents.slice(0, -1).map((r) => ({ ...r, values: [r.children[0], r.adults[0]] }))}
            />
          </div>
          <div>
            <h3>Number of immigrant grandparents</h3>
            <Survey
              subject="Age"
              title="Third generation by number of immigrant grandparents"
              headings={['One', 'Two', 'Three', 'Four']}
              href={grandparents}
              rows={['children', 'adults'].map((key, i) => ({
                code: key,
                label: ['0–17', '18–59'][i],
                values: (i === 0 ? view.grandparents.at(-1)!.children : view.grandparents.at(-1)!.adults).slice(1),
              }))}
            />
            <p>
              Only third-generation residents appear here. One person can have grandparents from several origins. A
              non-immigrant grandparent can be born abroad with French citizenship.
            </p>
          </div>
        </div>
      </details>
    </details>
  )
}

function SurveyContent({ book }: { book: Households }) {
  const query = useQuery()
  const view = homeValue({ book, query })
  return (
    <>
      <Partners view={view} />
      <Languages view={view} />
      <ByAge view={view} />
      <details className="soc-notes">
        <summary>Definitions and survey tables</summary>
        <p>
          Insee defines immigrants as residents born outside France without French citizenship at birth. Origin refers
          to a person’s or parent’s birthplace. A person can become a French citizen and remain in this statistical
          category.
        </p>
        <p>
          Partners can have formed a couple before arrival in France. Age at arrival and the age distribution differ
          between groups. The tables describe separate survey populations. No individual records are linked. Published
          percentages may differ from 100% in total due to rounding.
        </p>
        <p>
          Source: Insee · <a href={urls.partnersFile}>Partners, F5 ↓</a> ·{' '}
          <a href={urls.languagesFile}>Languages, F19 ↓</a> · 30 Mar 2023 ·{' '}
          <a href={urls.generationsFile}>Insee Première 1910 ↓</a> · 5 Jul 2022 ·{' '}
          <a href={urls.terms}>Open Licence 2.0</a> · <a href="/atlas/society/households.json">Extract ↓</a>
        </p>
      </details>
      <div className="community-links">
        {published.includes('migration') && (
          <a href={originLink({ query, origin: view.origin })}>
            France · {homeLabel(view.origin)} · Population and arrivals →
          </a>
        )}
        {published.includes('migration') && (
          <a href="/societies/migration/?country=FRA#fr-family">Completed family size →</a>
        )}
        <a href="#france">Religion across generations →</a>
      </div>
    </>
  )
}

export default function HouseholdSurvey() {
  const result = useData<Households>('households')
  return (
    <section className="community-block home-survey" id="households">
      <div className="chapter">
        <h2>France · Partners and family origins</h2>
      </div>
      {result.data ? <SurveyContent book={result.data} /> : <Waiting {...result} label="French household surveys" />}
    </section>
  )
}
