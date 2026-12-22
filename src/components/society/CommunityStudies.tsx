import { useRanking } from '../useRanking.tsx'
import { published } from '../../model/atlas-sections.ts'
import {
  affiliation,
  citizens,
  cohesion,
  fso,
  insee,
  languagesByAge,
  lebanonCitizens,
  lebanonEstimate,
  lebanonSources,
  parents,
  regularUse,
  residents,
  type Fraction,
} from '../../data/atlas/society/community-studies.ts'
import { percentage } from '../../model/society/communities.ts'

function Matrix({
  title,
  columns,
  rows,
  sources,
}: {
  title: string
  columns: string[]
  rows: Fraction[]
  sources: string[]
}) {
  const rank = useRanking('print')
  const sorted = rank.sort(rows, Object.fromEntries(columns.map((_, i) => [String(i), (row: Fraction) => row[i]])))
  return (
    <div className="scroll community-list case-table">
      <table aria-label={title}>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={col}>{rank.heading(String(i), col, i === 0)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map(([name, ...entries]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {entries.map((value, i) => (
                <td key={i} className="census-pct">
                  {value == null ? (
                    '—'
                  ) : (
                    <>
                      <i aria-hidden="true" style={{ width: value + '%' }} />
                      <a title={name + ' · ' + columns[i + 1]} href={sources[i] ?? sources[0]}>
                        {percentage(value)}
                      </a>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function France() {
  return (
    <section className="community-block" id="france">
      <h2>Religion in metropolitan France</h2>
      <p className="sub">
        <a href={insee}>INED & Insee · TeO2</a> · 2019–20 · Ages 18–59 in ordinary households, regardless of citizenship
      </p>
      <div className="case-columns">
        <div>
          <h3>Affiliation & practice</h3>
          <Matrix
            title="Religious affiliation and practice in metropolitan France"
            columns={['Affiliation', 'All', 'Attend', 'Pray']}
            rows={affiliation}
            sources={[insee + '#figure2', insee + '#figure5_radio1', insee + '#figure5_radio2']}
          />
          <p className="soc-caption">
            “All” covers everyone surveyed. Within each religion, “Attend” means at least monthly and “Pray” at least
            weekly. Rounding can turn a small share into 0%.
          </p>
        </div>
        <div>
          <h3>Parents’ affiliation & adult children</h3>
          <Matrix
            title="Respondents’ affiliation by parents’ religion"
            columns={['Parents', ...affiliation.map(([name]) => name)]}
            rows={parents}
            sources={[insee + '#figure6']}
          />
          <p className="soc-caption">
            Read across each row for adults’ answers. Mixed includes parents of different faiths or one unaffiliated
            parent. Single-parent households use the parent present.
          </p>
        </div>
      </div>
      <p className="soc-credit">
        <a href={insee + '#figure2'}>Source: Insee · TeO2, Figures 2, 5 and 6</a> · 30 Mar 2023 · Rounded percentages.
        The EU survey covers a different age range, period and citizenship base.{' '}
        <a href="#households">Partners and family origins →</a>
      </p>
    </section>
  )
}

function Switzerland() {
  const regions = ['All', 'German', 'French', 'Italian']
  return (
    <section className="community-block" id="switzerland">
      <h2>Multilingual Switzerland</h2>
      <p className="sub">
        <a href={fso + '16'}>Swiss Federal Statistical Office · 2024</a> · Permanent residents aged 15+ in private
        households ·{' '}
        <a href="https://dam-api.bfs.admin.ch/hub/api/dam/assets/34788124/master#page=2">14,451 interviews</a>
      </p>
      <div className="case-columns">
        <div>
          <h3>Languages used each week</h3>
          <Matrix
            title="Number of languages used at least weekly by age"
            columns={['Age', 'One', 'Two', 'Three or more']}
            rows={languagesByAge}
            sources={[fso + '9']}
          />
          <p className="soc-caption">
            Speaking, reading, writing or listening. This count groups German with Swiss German and Italian with local
            dialects.
          </p>
          <h3>Views by language region</h3>
          <Matrix
            title="Agreement by language region"
            columns={['Agree', ...regions]}
            rows={cohesion}
            sources={[fso + '15']}
          />
          <p className="soc-caption">
            Share agreeing that knowledge of several national languages matters for cohesion, or that schools should
            teach a national language as the first foreign language.
          </p>
        </div>
        <div>
          <h3>Weekly use by language region</h3>
          <Matrix
            title="Languages used in each linguistic region"
            columns={['Language', ...regions]}
            rows={regularUse}
            sources={[fso + '10']}
          />
          <p className="soc-caption">
            Each column covers one region or the whole country. Several answers possible. BCMS includes Bosnian,
            Croatian, Montenegrin and Serbian.
          </p>
        </div>
      </div>
      <p className="soc-credit">
        <a href={fso + '10'}>FSO · ELRC 2024 · Confidence intervals</a> · The 2024 survey method changed. Weekly use and
        main language are separate questions. <a href="#census">National tables ↓</a>
      </p>
    </section>
  )
}

function Lebanon() {
  return (
    <section className="community-block" id="lebanon">
      <div className="soc-row">
        <h2>Religion in Lebanon</h2>
        {published.includes('lebanon') && <a href="/societies/lebanon/">Seats, parties & alliances →</a>}
      </div>
      <p className="sub">
        <a href={lebanonCitizens}>Last official census · 1932</a> · The two estimates cover different populations and
        use different categories.
      </p>
      <div className="case-columns">
        <div>
          <h3>Residents · 2020 estimate</h3>
          <Matrix
            title="Lebanon resident estimates"
            columns={['Religious group', 'Share']}
            rows={residents}
            sources={[lebanonEstimate]}
          />
          <p className="soc-caption">
            <a href={lebanonSources}>Pew’s sources for Lebanon</a> combine 2018 and 2019 surveys with research on
            migrants. Four remaining groups each round below 0.1%.
          </p>
        </div>
        <div>
          <h3>Citizens · Reported in 2023 edition</h3>
          <Matrix
            title="Lebanon citizen estimates"
            columns={['Religious group', 'Share']}
            rows={citizens}
            sources={[lebanonCitizens]}
          />
          <p className="soc-caption">
            <a href={lebanonCitizens}>Statistics Lebanon</a> includes Druze in its Muslim estimate. The report lists
            Druze separately at 5.5% of citizens. Field dates and margins of error unavailable.
          </p>
        </div>
      </div>
      <p className="soc-credit">
        <a href={lebanonEstimate}>Religion in Lebanon</a> ·{' '}
        <a href="https://doi.org/10.58094/hffy-jz73">Hackett et al., The Future of World Religions Data Explorer</a> · ©
        2026 Pew Research Center, Washington, D.C., 18 Nov 2026 · Baseline only.{' '}
        <a href={lebanonCitizens}>U.S. Department of State · International Religious Freedom, Lebanon § I</a>.
      </p>
    </section>
  )
}

export default function CommunityStudies({ id }: { id: string }) {
  return id === 'FRA' ? <France /> : id === 'CHE' ? <Switzerland /> : id === 'LBN' ? <Lebanon /> : null
}
