import { lazy, Suspense, useState } from 'react'
import type { DeskProps } from '../AtlasDesk.tsx'
import type { CommunitiesIndex } from '../../model/society/communities.ts'
import { published } from '../../model/atlas-sections.ts'
import { localCountries, localTitle } from '../../data/atlas/society/local.ts'
import { useData, useQuery } from './useData.ts'
import { Waiting } from './Series.tsx'
import Affiliation from './Affiliation.tsx'
import Census from './Census.tsx'
import Contacts from './Contacts.tsx'
import CommunityStudies from './CommunityStudies.tsx'
import Executive from './Executive.tsx'
import CommunityLocal from './CommunityLocal.tsx'
import './society.css'
import './communities.css'

const SwedenVotes = lazy(() => import('./SwedenVotes.tsx'))
const HouseholdSurvey = lazy(() => import('./HouseholdSurvey.tsx'))

export default function Communities(desk: DeskProps) {
  const query = useQuery()
  // Keep the map a reader is using in place when they pick another country.
  const [first] = useState(
    () =>
      query.get('first') ||
      (desk.id === 'FRA' && ['homeOrigin', 'homeAge', 'homeBand', 'frGroup'].some((key) => query.has(key))
        ? 'households'
        : desk.id === 'SWE' && query.has('voteBody')
          ? 'representation'
          : query.has('localTopic') || query.has('district') || query.has('division')
            ? 'local'
            : query.has('faith') || query.has('faithSource')
              ? 'affiliation'
              : query.has('contact')
                ? 'contacts'
                : desk.id === 'CHE' || desk.id === 'LBN'
                  ? 'cases'
                  : query.has('topic')
                    ? 'census'
                    : 'affiliation'),
  )
  const result = useData<CommunitiesIndex>('communities')
  if (!result.data) return <Waiting {...result} label="community surveys" />
  const { index, surveys, sources } = result.data
  const country = desk.countries.find((c) => c.id === desk.id)?.name ?? desk.id
  const census = <Census key="census" desk={desk} index={index} sources={sources} />
  const contacts = <Contacts key="contacts" desk={desk} surveys={surveys} />
  const cases = <CommunityStudies key="cases" id={desk.id} />
  const hasSurvey = !!surveys[desk.id]
  const areas = localCountries[desk.id] ? <CommunityLocal key="local" id={desk.id} /> : null
  const local =
    desk.id === 'FRA'
      ? ['france', 'TeO2 survey']
      : desk.id === 'LBN'
        ? ['lebanon', 'Residents & citizens']
        : desk.id === 'CHE'
          ? ['switzerland', 'Language regions']
          : null
  const vote =
    desk.id === 'SWE' ? (
      <Suspense fallback={<p className="soc-caption">Swedish election registers…</p>} key="representation">
        <SwedenVotes />
      </Suspense>
    ) : null
  const household =
    desk.id === 'FRA' ? (
      <Suspense fallback={<p className="soc-caption">French household surveys…</p>} key="households">
        <HouseholdSurvey />
      </Suspense>
    ) : null
  const sections = [
    <Affiliation key="affiliation" {...desk} />,
    areas,
    cases,
    vote,
    household,
    hasSurvey ? contacts : null,
    census,
  ]
  const links = [
    ['affiliation', 'Religion'],
    ...(areas ? [['local', localTitle({ id: desk.id })]] : []),
    ...(local ? [local] : []),
    ...(vote ? [['representation', 'Voters & representatives']] : []),
    ...(household ? [['households', 'Partners & families']] : []),
    ...(hasSurvey ? [['contacts', 'EU contacts']] : []),
    ['census', 'National tables'],
    ['access', 'Executive access'],
    ...(!hasSurvey ? [['europe', 'EU contacts']] : []),
  ]
  return (
    <div className="soc-data community">
      <nav className="community-skip" aria-label="Community figures">
        {links.map(([id, text]) => (
          <a href={'#' + id} key={id}>
            {text}
          </a>
        ))}
      </nav>
      {sections.find((section) => section?.key === first)}
      {sections.filter((section) => section?.key !== first)}
      <Executive {...desk} />
      <section className="community-block">
        <h3>{country} · Further sources</h3>
        <div className="community-links">
          <a href="https://www.pewresearch.org/religion/feature/religious-composition-by-country-2010-2070/">
            Pew · Religious composition by country
          </a>
          <a href={'/societies/?country=' + desk.id + '#age-profile'}>Age structure →</a>
          {published.includes('migration') && (
            <a href={'/societies/migration/?country=' + desk.id}>Birthplace & citizenship →</a>
          )}
          {published.includes('politics') && (
            <a href={'/societies/politics/?country=' + desk.id}>Political representation →</a>
          )}
        </div>
        <div className="community-links">
          <a href="?country=CHE&topic=language">Switzerland · Language use</a>
          <a href="?country=LBN">Lebanon · Residents & citizens</a>
          <a href="?country=SWE&voteBody=parliament#representation">Sweden · Voters & representatives</a>
          <a href="?country=FRA#france">France · Religious practice</a>
          <a href="?country=FRA&homeOrigin=all#households">France · Partners and family origins</a>
          <a href="?country=GBR&division=ew&localTopic=faithHouse&localBase=1#local">
            England & Wales · Religions at home
          </a>
          <a href="?country=CAN&localTopic=language#local">Canada · Home languages</a>
          <a href="?country=IND&localTopic=language#local">India · Mother tongues</a>
        </div>
      </section>
      {!hasSurvey && (
        <details className="soc-notes" id="europe">
          <summary>European Union · Friends, acquaintances & identity in 27 countries</summary>
          {contacts}
        </details>
      )}
    </div>
  )
}
