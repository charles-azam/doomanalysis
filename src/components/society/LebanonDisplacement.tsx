import { internalData, lebanonIdps } from '../../model/society/displacement.ts'
const format = (value: number) => value.toLocaleString('en')
const source =
  'https://api.unhcr.org/population/v1/population/?yearFrom=2024&yearTo=2025&coa=LBN&coo=LBN&cf_type=ISO&limit=100'
export function LebanonDisplacement() {
  const [first, second] = lebanonIdps
  return (
    <details className="lb-difference">
      <summary>
        2024 · UNHCR {format(first.unhcr)} · IDMC {format(first.idmc)}
      </summary>
      <p className="sub">Lebanon · Conflict displacement at year-end. Returns cover the whole year.</p>
      <table aria-label="Lebanon displacement and returns">
        <thead>
          <tr>
            <th>Year</th>
            <th>
              <a href={internalData.csv}>IDMC</a>
            </th>
            <th>
              <a href={source}>UNHCR</a>
            </th>
            <th>
              <a href={source}>Returns</a>
            </th>
          </tr>
        </thead>
        <tbody>
          {lebanonIdps.map((entry) => (
            <tr key={entry.year}>
              <td>{entry.year}</td>
              <td>{format(entry.idmc)}</td>
              <td>{format(entry.unhcr)}</td>
              <td>{format(entry.returned)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sub">
        The gap in {first.year} equals UNHCR’s count of returning residents. In {second.year} the two year-end counts
        agree, despite further returns.
      </p>
      <p className="sub">
        <a href="https://api.internal-displacement.org/sites/default/files/publications/documents/idmc-grid-2025-global-report-on-internal-displacement.pdf#page=31">
          IDMC
        </a>{' '}
        describes damaged homes and unexploded ordnance after the ceasefire. People could return while still lacking a
        safe home.
      </p>
      <small>
        <a href={internalData.terms}>IDMC · GIDD</a> · <a href={internalData.license}>CC BY 3.0 IGO</a> ·{' '}
        <a href={source}>UNHCR Refugee Population Statistics Database</a> ·{' '}
        <a href="https://www.unhcr.org/what-we-do/data-and-publications/data-and-statistics/terms-use-datasets">
          Terms
        </a>{' '}
        · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      </small>
    </details>
  )
}
