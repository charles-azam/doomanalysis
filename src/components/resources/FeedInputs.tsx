import { useRanking } from '../useRanking.tsx'
import { fraction, total } from '../../model/resources/format.ts'
import {
  equivalents,
  farm,
  history,
  ingredientWeight,
  leadingPlant,
  marine,
  oil,
  plant,
  regions,
  salmon,
  source,
  unassigned,
  catchEquivalent,
} from '../../model/resources/feed-inputs.ts'
import './feed-inputs.css'

function OriginTable() {
  const rank = useRanking()
  const rows = rank.sort(regions, {
    name: (r) => r.name,
    meal: (r) => r.meal,
    oil: (r) => r.oil,
    value: (r) => r.value,
    share: (r) => r.share,
  })
  const pacific = regions.find((r) => r.id === '87')!
  const split = (whole?: number, trim?: number) =>
    'Whole catch · ' + total(whole) + ' t / Trimmings · ' + total(trim) + ' t'
  return (
    <div>
      <div className="res-line">
        <h3>Marine ingredients</h3>
        <a href={source.geography}>Fig. 5 · 2020</a>
      </div>
      <p className="sub">
        <a href={source.journal}>Meal and oil</a> in tonnes, including trimmings. Share of{' '}
        <a href={source.list}>{total(marine)} t</a> of marine ingredients.
      </p>
      <div className="scroll">
        <table className="res-table feed-origin-table" aria-label="Norwegian salmon feed by fishing area">
          <thead>
            <tr>
              <th>{rank.heading('name', 'FAO area', true)}</th>
              <th>{rank.heading('meal', 'Meal')}</th>
              <th>{rank.heading('oil', 'Oil')}</th>
              <th>{rank.heading('value', 'Total')}</th>
              <th>{rank.heading('share', 'Share')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">
                  <a href={r.url}>
                    {r.id} · {r.name} ↑
                  </a>
                </th>
                <td>
                  {r.meal != null ? (
                    <a href={source.journal} title={split(r.wholeMeal, r.mealTrim)}>
                      {total(r.meal)}
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {r.oil != null ? (
                    <a href={source.journal} title={split(r.wholeOil, r.oilTrim)}>
                      {total(r.oil)}
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  <a href={source.geography}>{total(r.value)}</a>
                </td>
                <td>
                  <a href={source.geography}>{fraction({ value: r.value, sum: marine })}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        <a href={pacific.url}>Area 87</a> supplied{' '}
        <a href={source.journal} title={total(pacific.value) + ' ÷ ' + total(ingredientWeight)}>
          {((100 * pacific.value) / ingredientWeight).toFixed(2)}% of all feed ingredients
        </a>
        . Its oil includes{' '}
        <a href={source.journal}>
          {total(pacific.wholeOil)} t from whole catches and {total(pacific.oilTrim)} t from trimmings
        </a>
        .
      </p>
      <p className="res-foot">
        Outside the ten areas, <a href={source.list}>{total(farm)} t</a> came from farm trimmings and{' '}
        <a href={source.journal}>{total(unassigned)} t</a> lack an origin. Area 87 covers waters off Peru. A fishing
        area cannot identify the exporter.
      </p>
    </div>
  )
}
function Forage() {
  const rank = useRanking()
  const rows = rank.sort(equivalents, {
    product: (r) => r.product,
    whole: (r) => r.whole,
    rate: (r) => r.yield,
    value: (r) => r.value,
  })
  const alternative = catchEquivalent({ tonnes: oil.whole, yieldRate: 0.05, harvest: salmon })!
  return (
    <div>
      <div className="res-line">
        <h3>Forage fish per kg of salmon</h3>
        <a href={source.checks}>Nofima · table 22</a>
      </div>
      <p className="sub">
        Meal and oil from whole catches, excluding trimmings · <a href={source.production}>{total(salmon)} t</a> of
        salmon produced
      </p>
      <div className="scroll">
        <table className="res-table">
          <thead>
            <tr>
              <th>{rank.heading('product', 'Product', true)}</th>
              <th>{rank.heading('whole', 'Tonnes')}</th>
              <th>{rank.heading('rate', 'Yield')}</th>
              <th>{rank.heading('value', 'kg/kg')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.product}>
                <th scope="row">{r.product}</th>
                <td>
                  <a href={source.ingredients}>{total(r.whole)}</a>
                </td>
                <td>
                  <a href={source.yields}>{Number((100 * r.yield).toFixed(1))}%</a>
                </td>
                <td>
                  <a href={source.checks}>
                    <b>{r.value.toFixed(2)}</b>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="res-foot">
        Ingredient tonnes ÷ yield ÷ salmon tonnes. One fish yields both products, so these equivalents overlap. Species
        and season affect oil yield.
      </p>
      <details>
        <summary>At 5% oil yield · {alternative.toFixed(2)} kg/kg</summary>
        <p>
          <a href={source.yields}>Nofima</a> assumes a 9.3% oil yield for this feed mix and cites 5% as a common global
          assumption. At 5%, the same oil requires {total(oil.whole)} t ÷ 0.05 ÷ {total(salmon)} t ≈{' '}
          {alternative.toFixed(2)} kg of forage fish per kg of salmon. Both calculations include a small amount of
          krill.
        </p>
      </details>
      <div className="res-line">
        <h3>Plant inputs</h3>
        <a href={source.list}>{fraction({ value: plant, sum: ingredientWeight })} of all inputs</a>
      </div>
      <p className="sub">Three largest ingredients by weight · Raw crops open in Agriculture.</p>
      <dl>
        {leadingPlant.map((r) => (
          <div key={r.name}>
            <dt>
              {r.name}
              {r.code && (
                <>
                  {' '}
                  · <a href={'/industries/agriculture/?product=' + r.code + '&view=tonnes#product'}>{r.crop} ↗</a>
                </>
              )}
            </dt>
            <dd>
              <a href={source.ingredients}>{total(r.tonnes)} t</a>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
function IngredientHistory() {
  const rank = useRanking('year')
  const rows = rank.sort(
    history.map(([year, meal, oil]) => ({ year, meal, oil, share: meal + oil })),
    { year: (r) => r.year, meal: (r) => r.meal, oil: (r) => r.oil, share: (r) => r.share },
  )
  return (
    <details>
      <summary>Marine share of salmon feed · 1990 to 2020</summary>
      <div className="scroll">
        <table className="res-table input-history">
          <thead>
            <tr>
              <th>{rank.heading('year', 'Year')}</th>
              <th>{rank.heading('meal', 'Meal')}</th>
              <th>{rank.heading('oil', 'Oil')}</th>
              <th>{rank.heading('share', 'Total')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.year}>
                <th scope="row">{r.year}</th>
                <td>
                  <a href={source.comparisons}>{r.meal.toFixed(1)}%</a>
                </td>
                <td>
                  <a href={source.comparisons}>{r.oil.toFixed(1)}%</a>
                </td>
                <td>
                  <a href={source.comparisons} className="ingredient-track">
                    <i>
                      <span style={{ width: r.share + '%' }} />
                    </i>{' '}
                    {r.share.toFixed(1)}%
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        These seven observations include trimmings. The <a href={source.future}>2025 follow-up</a> is a separate study.
        No 2020 shares are applied to later feed totals.
      </p>
    </details>
  )
}
export function FeedInputs() {
  return (
    <details className="feed-inputs" id="feed-origins">
      <summary>Salmon feed in 2020 · fishing grounds, crops & oil yields</summary>
      <p>
        <a href={source.project}>Aas, Ytrestøyl & Åsgård · Nofima</a> · In 2020{' '}
        <a href={source.report + '#page=12'}>four producers in Norway</a> used{' '}
        <a href={source.list}>{total(ingredientWeight)} t</a> of ingredients for salmon feed, including a small amount
        fed to trout. Ingredient weight includes moisture and differs from finished feed sold.
      </p>
      <div className="res-split">
        <OriginTable />
        <Forage />
      </div>
      <IngredientHistory />
    </details>
  )
}
