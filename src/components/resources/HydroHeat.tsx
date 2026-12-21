import { annualReading, energySources as source, type Deployment, type Form } from '../../model/resources/energy.ts'
import { total } from '../../model/resources/format.ts'

type Resource = 'hydro' | 'geothermal'
type Props = { data: Deployment; open: (t: Resource, form: Form) => void }

function Fleet({ tech, data, open }: Props & { tech: Resource }) {
  const country = tech === 'hydro' ? 'NOR' : 'WLD'
  const row = data[tech][country]
  const mw = annualReading({ series: row.mw, form: 'mw', year: 2025 })!
  const gwh = annualReading({ series: row.gwh, form: 'gwh', year: 2024 })!
  return (
    <p className="res-foot">
      {tech === 'hydro' ? 'Norway · Renewable hydro' : 'World · All geothermal plants'} ·{' '}
      <a href={mw.source}>{total(mw.number)} GW</a> in 2025 · <a href={gwh.source}>{total(gwh.number)} TWh</a> in 2024.{' '}
      <button className="res-link" type="button" onClick={() => open(tech, 'gwh')}>
        Map generation ↑
      </button>
    </p>
  )
}

export function HydroHeat(props: Props) {
  const dam = source.hydroData + '#page=2'
  const subsurface = source.geo + '#page=45'
  return (
    <section className="res-chapter" id="hydro-heat">
      <h2>Hydro upgrades and geothermal energy</h2>
      <div className="res-split res-rule">
        <div>
          <h3>Norway · Additional hydropower</h3>
          <p className="sub">
            Sites passing the engineering and cost tests · <a href={source.nve}>NVE 2026</a>
          </p>
          <table className="res-table">
            <thead>
              <tr>
                <th>Project size</th>
                <th>Capacity</th>
                <th>Annual output</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Small</th>
                <td>
                  <a href={source.nve}>4 GW</a>
                </td>
                <td>
                  <a href={source.nve}>14 TWh</a> · <a href="#small-hydro">Sites ↑</a>
                </td>
              </tr>
              <tr>
                <th scope="row">Large</th>
                <td>
                  <a href={source.nve}>16 GW</a>
                </td>
                <td>
                  <a href={source.nve}>6 TWh</a>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="res-foot">
            Small plants offer most of the extra energy. Larger projects include pumps that can raise peak power while
            consuming electricity.
          </p>
          <Fleet {...props} tech="hydro" />
          <details>
            <summary>Which sites can be developed?</summary>
            <p>
              <a href={source.nve}>NVE</a> evaluates flow, head, distance to the grid and cost. It excludes protected
              areas but includes previously rejected applications totalling 3.9 TWh per year. Permits, grid capacity and
              environmental impacts limit what can be built.
            </p>
            <p>
              <b>Near-global hydropower study · 2017</b>
              <br />
              <a href={source.hydro}>Gernaat and colleagues</a> · TWh per year · <a href={dam}>Supplementary table 1</a>
            </p>
            <table className="res-table">
              <thead>
                <tr>
                  <th>Cost limit</th>
                  <th>All sites</th>
                  <th>Remaining</th>
                  <th>Ecological</th>
                </tr>
              </thead>
              <tbody>
                {[
                  [500, 13316, 9523, 5689],
                  [100, 8804, 5729, 3301],
                ].map(([price, ...values]) => (
                  <tr key={price}>
                    <th scope="row">&lt;${price}/MWh</th>
                    {values.map((v) => (
                      <td key={v}>
                        <a href={dam}>{total(v)}</a>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              Each step narrows the previous set. The lower price threshold is a subset of the higher one. The study
              lacks data above 60° N and omits Norway, Sweden and Finland. Its remaining sites reflect development at
              the time of the study.
            </p>
          </details>
        </div>
        <div>
          <h3>World · Enhanced geothermal power</h3>
          <p className="sub">
            Technical capacity below US$300/MWh · <a href={subsurface}>IEA / Project InnerSpace 2024</a>
          </p>
          <table className="res-table">
            <thead>
              <tr>
                <th>Reservoir depth</th>
                <th>Potential</th>
                <th>Operating life</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Under 5 km</th>
                <td>
                  <a href={subsurface}>≈42 TW</a>
                </td>
                <td>
                  <a href={source.geo + '#page=43'}>20 years</a>
                </td>
              </tr>
              <tr>
                <th scope="row">5–8 km</th>
                <td>
                  <a href={subsurface}>&gt;550 TW</a>
                </td>
                <td>
                  <a href={source.geo + '#page=43'}>20 years</a>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="res-foot">
            The largest resource lies deeper. Wells must sustain flow through hot rock long enough to recover the cost
            of drilling. One TW is 1,000 GW.
          </p>
          <Fleet {...props} tech="geothermal" />
          <details>
            <summary>Heat recovery and drilling costs</summary>
            <p>
              <a href={source.geo + '#page=43'}>The study</a> screens reservoirs at 150–250°C, assumes 20% heat recovery
              and converts usable heat to power at an 80% capacity factor. The model omits grid connection costs.
            </p>
            <p>
              <a href={source.geo + '#page=44'}>Engineering assumptions</a> include US$2,000 per metre for drilling,
              US$2,800 per metre for stimulation, and US$2,250 per kW for the power plant. Enhanced systems increase
              permeability so water can circulate.
            </p>
            <p>
              <a href={source.geo}>The Future of Geothermal Energy</a> · IEA 2024 · <a href={source.cc}>CC BY 4.0</a>.
              These global estimates use a three-dimensional geological model independent of the surface measurements
              above.
            </p>
          </details>
        </div>
      </div>
    </section>
  )
}
