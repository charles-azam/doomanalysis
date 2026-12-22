import { useMemo, useState, useSyncExternalStore } from 'react'
import GovernancePanel from './Governance.tsx'
import { bankFilter, type Governance } from '../../model/relations/governance.ts'
import { tradeMilestones, type TradeBook } from '../../model/relations/multilateral.ts'
import { Multilateral } from './Multilateral.tsx'
import { pairMissions, type Operations } from '../../model/relations/peacekeeping.ts'
import Peacekeeping from './Peacekeeping.tsx'
import type { DeskProps } from '../AtlasDesk.tsx'
import type { StockProfile } from '../../model/society/migration.ts'
import type { Dossier } from '../../model/relations/conflict.ts'
import type { Missions as Directory } from '../../model/relations/missions.ts'
import { securityRecord, type Alliances } from '../../model/relations/alliances.ts'
import {
  calendar,
  initialPartner,
  pairedSeries,
  pairJourney,
  type Goods,
  type Treaties,
  type Votes,
} from '../../model/relations/pairs.ts'
import { diplomacy } from '../../data/atlas/relations/diplomacy.ts'
import { Loading, YearPicker } from './Common.tsx'
import { asYear, param, update, useFile } from './hooks.ts'
import PairArchive from './PairArchive.tsx'
import PairTimeline from './PairTimeline.tsx'
import Voting from './Voting.tsx'
import Missions from './Missions.tsx'
import Security from './Security.tsx'
import './pair.css'

function subscribe(refresh: () => void) {
  window.addEventListener('atlas-position', refresh)
  return () => window.removeEventListener('atlas-position', refresh)
}
function ReversePair({
  id,
  partner,
  year,
  operations,
}: {
  id: string
  partner: string
  year: number
  operations?: Operations
}) {
  const params = new URLSearchParams(
    useSyncExternalStore(
      subscribe,
      () => location.search,
      () => '',
    ),
  )
  const query = (field: string) => params.get(field) ?? ''
  return (
    <a
      href={
        pairJourney({ id, partner, year, query: params, reverse: true }).href +
        bankFilter({ requested: query('bank'), year: query('bankYear'), unit: query('rights') }) +
        (operations && Object.hasOwn(operations, query('mission')) ? '&mission=' + query('mission') : '') +
        (/^[A-Z]{3}$/.test(query('rollPeer')) ? '&rollPeer=' + query('rollPeer') : '')
      }
    >
      Reverse pair
    </a>
  )
}

export default function Relations({ id, countries }: DeskProps) {
  const [year, selectYear] = useState(() => asYear({ min: 1946, max: 2026, initial: 2024 }))
  const rollPeer = useSyncExternalStore(
    subscribe,
    () => param('rollPeer'),
    () => '',
  )
  const requested = useSyncExternalStore(
    subscribe,
    () => param('partner'),
    () => '',
  )
  const stock = useFile<StockProfile>('/atlas/society/migration/' + id + '.json')
  const history = useFile<Dossier>('/atlas/relations/conflict/' + id + '.json')
  const votes = useFile<Votes>('/atlas/relations/votes.json')
  const goods = useFile<Goods>('/atlas/relations/goods/' + id + '.json')
  const treaties = useFile<Treaties>('/atlas/relations/treaties.json')
  const missions = useFile<Directory>('/atlas/relations/missions/' + id + '.json')
  const alliances = useFile<Alliances>('/atlas/relations/alliances.json')
  const governance = useFile<Governance>('/atlas/relations/governance.json')
  const register = useFile<TradeBook>('/atlas/relations/multilateral.json')
  const operations = useFile<Operations>('/atlas/relations/peacekeeping.json')
  const available = countries.map((p) => p.id)
  const partner = goods.data ? initialPartner({ id, requested, available, goods: goods.data }) : ''
  const peacekeeping = useMemo(
    () => (operations.data && partner ? pairMissions({ book: operations.data, id, partner }) : undefined),
    [id, partner, operations.data],
  )
  if (!goods.data) return <Loading what="bilateral trade" request={goods} />
  if (!stock.data) return <Loading what="residence data" request={stock} />
  if (!votes.data) return <Loading what="voting records" request={votes} />
  if (!treaties.data) return <Loading what="trade agreements" request={treaties} />
  if (!history.data) return <Loading what="conflict records" request={history} />
  const names = Object.fromEntries(countries.map((p) => [p.id, p.name]))
  const home = names[id],
    peer = names[partner]
  const setYear = (next: number) => {
    selectYear(next)
    update({ country: id, partner, year: next })
  }
  const choosePartner = (next: string) => {
    if (next === id || !available.includes(next)) return
    update({ country: id, partner: next, year, ...(next === rollPeer ? { rollPeer: partner } : {}) })
  }
  const notes = diplomacy({ id, partner })
  const links = register.data ? tradeMilestones({ book: register.data, id, partner }) : undefined
  const security = alliances.data ? securityRecord({ book: alliances.data, id, partner }) : undefined
  const series = pairedSeries({
    id,
    partner,
    history: history.data,
    votes: votes.data,
    goods: goods.data,
    treaties: treaties.data,
    stock: stock.data,
  })
  const other = id === 'FRA' ? (partner === 'DZA' ? 'DEU' : 'DZA') : ''
  return (
    <div className="relations pair-book">
      <div className="rl-heading">
        <h2>
          Relations with{' '}
          <select aria-label="Partner country" value={partner} onChange={(e) => choosePartner(e.target.value)}>
            {countries
              .filter((p) => p.id !== id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </h2>
        <div className="rl-options">
          {other && (
            <button type="button" className="rl-link" onClick={() => choosePartner(other)}>
              {names[other]}
            </button>
          )}
          <ReversePair id={id} partner={partner} year={year} operations={operations.data} />
          <YearPicker year={year} years={calendar} pick={setYear} label="Year of comparison" />
        </div>
      </div>
      <p className="sub">
        {home} ({id}) and {peer} ({partner}) · Select a year to compare the records
      </p>
      <PairTimeline
        id={id}
        partner={partner}
        home={home}
        peer={peer}
        year={year}
        setYear={setYear}
        series={series}
        missions={missions.data}
        security={security}
        peacekeeping={peacekeeping}
        trade={links}
        notes={notes}
      />
      <Voting
        votes={votes.data}
        rollPeer={rollPeer}
        id={id}
        partner={partner}
        countries={countries}
        year={year}
        setYear={setYear}
        choosePartner={choosePartner}
      />
      {missions.data ? (
        <Missions
          missions={missions.data}
          id={id}
          partner={partner}
          countries={countries}
          year={year}
          setYear={setYear}
          choosePartner={choosePartner}
        />
      ) : (
        <div id="missions">
          <Loading what="diplomatic posts" request={missions} />
        </div>
      )}
      {operations.data && peacekeeping ? (
        <Peacekeeping
          book={operations.data}
          record={peacekeeping}
          id={id}
          partner={partner}
          countries={countries}
          year={year}
          setYear={setYear}
          choosePartner={choosePartner}
        />
      ) : (
        <div id="peacekeeping">
          <Loading what="UN peacekeeping records" request={operations} />
        </div>
      )}
      {governance.data ? (
        <GovernancePanel
          id={id}
          book={governance.data}
          partner={partner}
          countries={countries}
          choosePartner={choosePartner}
        />
      ) : (
        <div id="institutions">
          <Loading what="institutional voting rights" request={governance} />
        </div>
      )}
      <PairArchive
        series={series}
        id={id}
        year={year}
        actors={history.data.actors}
        notes={notes}
        pick={setYear}
        multilateral={
          register.data && links ? (
            <Multilateral id={id} partner={partner} book={register.data} links={links} year={year} />
          ) : (
            <div id="multilateral">
              <Loading what="trade milestones" request={register} />
            </div>
          )
        }
        security={
          security ? (
            <Security security={security} id={id} partner={partner} year={year} pick={setYear} />
          ) : (
            <Loading what="security agreements" request={alliances} />
          )
        }
      />
    </div>
  )
}
