import { published } from '../../model/atlas-sections.ts'
import { references } from '../../data/atlas/relations/diplomacy.ts'
import { wto, type TradeMilestones, type TradeBook, type Milestone } from '../../model/relations/multilateral.ts'
import { useRanking } from '../useRanking.tsx'
import './multilateral.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
export function Multilateral({
  id,
  partner,
  year,
  book,
  links,
}: {
  id: string
  partner: string
  year: number
  book: TradeBook
  links: TradeMilestones
}) {
  const rank = useRanking('none')
  const rows = rank.sort(links.rows, { name: (r) => r.label, home: (r) => r.first?.date, away: (r) => r.second?.date })
  function cell(item?: Milestone) {
    if (!item) return <td className="rl-num">—</td>
    const date = dateFormat.format(new Date(item.date))
    return (
      <td className={'rl-num' + (item.date.startsWith(String(year)) ? ' selected' : '')}>
        <a href={item.source} title={item.notice ? 'WTO · WT/Let/' + item.notice : undefined}>
          {date}
        </a>
        {item.note && <small>{item.note}</small>}
      </td>
    )
  }
  const { credit } = book
  return (
    <section id="multilateral" className="trade-steps">
      <h3>Multilateral trade rules</h3>
      <p className="rl-smallsub">
        <a href={wto.members}>World Trade Organization</a> · Membership and protocol dates · December 2026
      </p>
      {rows.length ? (
        <table className="rl-table">
          <thead>
            <tr>
              <th>{rank.heading('name', 'Milestone', true)}</th>
              <th className="rl-num">{rank.heading('home', id)}</th>
              <th className="rl-num">{rank.heading('away', partner)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row">
                  <a href={r.link}>{r.label}</a>
                  {r.key === 'talks' && <small>Date established</small>}
                  {(r.key === 'customs' || r.key === 'fisheries') && <small>Entry into force</small>}
                </th>
                {cell(r.first)}
                {cell(r.second)}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="rl-smallsub">No entry for either place in these records.</p>
      )}
      {rows.some((r) => r.key === 'talks') && (
        <p className="rl-smallsub">
          A working party examines an application. Membership requires a separate decision and acceptance.
        </p>
      )}
      <details className="rl-disclosure">
        <summary>Legal dates and sources</summary>
        <dl>
          <dt>Membership</dt>
          <dd>
            <a href={credit.gatt}>GATT 1947</a> dates use the historical parties, including Zaire. The former Yugoslavia
            has no successor assigned. We use the <a href={credit.tunisia}>GATT notice</a> for Tunisia and WTO profiles
            for Bulgaria and Bolivia, where summary dates in the historical list or the{' '}
            <a href={credit.check}>UN register</a> differ. The WTO recognizes separate customs territories including
            Chinese Taipei.
          </dd>
          <dt>Coverage</dt>
          <dd>
            A blank means no entry in these records. A government can be party to a protocol before it implements all
            commitments. These dates alone cannot establish which rules apply to a particular shipment or country pair.
          </dd>
          <dt>Customs</dt>
          <dd>
            The <a href={wto.customs}>Trade Facilitation Agreement</a> covers customs procedures, release and clearance.
            The <a href={credit.register + '#page=118'}>protocol</a> came into force on 22 February 2017 for the first
            group. For the UK, the <a href={credit.register + '#page=123'}>2021 notice</a> continued previous coverage
            through the EU.
          </dd>
          <dt>Fisheries</dt>
          <dd>
            <a href={wto.fisheries}>Article 3</a> limits subsidies linked to illegal, unreported and unregulated
            fishing. The <a href={credit.register + '#page=124'}>protocol</a> came into force on 15 September 2025 for
            the first group. Later acceptances include <a href={wto.accepts}>Vanuatu and Angola</a>.
            {published.includes('oceans') && (
              <>
                {' '}
                <a href={'/planet/oceans/?country=' + id}>{id} fisheries →</a>
              </>
            )}
          </dd>
          <dt>European Union</dt>
          <dd>
            The EU and its <a href={references.eu}>member states</a> have their own WTO memberships. We label the EU
            instruments for <a href={credit.register + '#page=120'}>trade facilitation</a> and{' '}
            <a href={wto.union}>fisheries subsidies</a> separately.
          </dd>
          <dt>Sources</dt>
          <dd>
            <a href={wto.members}>WTO member profiles</a> · <a href={wto.talks}>Accession files</a> ·{' '}
            <a href={credit.register}>Treaty instruments through 31 October 2026</a> ·{' '}
            <a href={wto.dates}>Trade facilitation acceptances</a> · <a href={wto.accepts}>Fisheries acceptances</a> ·{' '}
            <a href={credit.terms}>WTO terms</a>
          </dd>
        </dl>
      </details>
    </section>
  )
}
