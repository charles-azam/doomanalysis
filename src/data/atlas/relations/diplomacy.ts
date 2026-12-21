import { pairKey } from '../../../model/relations/pairs.ts'

export const references = {
  euAid: 'https://www.eeas.europa.eu/eeas/article-427-teu-eus-mutual-assistance-clause_en',
  nato: 'https://www.nato.int/en/about-us/organization/nato-member-countries',
  north:
    'https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1949/04/04/the-north-atlantic-treaty',
  eu: 'https://european-union.europa.eu/principles-countries-history/eu-countries_en',
  exit: 'https://www.consilium.europa.eu/en/policies/the-eu-uk-withdrawal-agreement/timeline-eu-uk-withdrawal-agreement/',
  elysee: 'https://www.elysee.fr/charles-de-gaulle/1963/01/31/signature-du-traite-de-lelysee-22-janvier-1963',
  aachen:
    'https://www.diplomatie.gouv.fr/fr/le-ministere-en-action/promouvoir-une-europe-souveraine/la-cooperation-franco-allemande/le-traite-d-aix-la-chapelle-sur-la-cooperation-et-l-integration-franco-allemandes',
  treaty:
    'https://www.bundesregierung.de/resource/blob/974430/1570126/60224b29f99aeee3ea001dba8bb0fd8b/2019-01-19-vertrag-von-aachen-data.pdf#page=5',
  de2024:
    'https://www.elysee.fr/emmanuel-macron/2024/05/29/conclusions-du-conseil-franco-allemand-de-defense-et-de-securite',
  de2026:
    'https://www.bundesregierung.de/breg-de/aktuelles/joint-declaration-of-president-macron-and-chancellor-merz-2409268',
  evian:
    'https://www.diplomatie.gouv.fr/fr/archives-bibliotheque/publications-et-travaux-scientifiques/hors-collection/vers-la-paix-en-algerie-les-negociations-d-evian-dans-les-archives-diplomatiques-francaises',
  algiers:
    'https://www.elysee.fr/emmanuel-macron/2022/08/27/declaration-dalger-pour-un-partenariat-renouvele-entre-la-france-et-lalgerie',
  trade: 'https://www.eeas.europa.eu/algeria/european-union-and-algeria_en',
  alg2024: 'https://www.mfa.gov.dz/fr/announcements/statement-of-the-ministry-of-foreign-affairs-1',
  fr2024: 'https://www.elysee.fr/front/pdf/elysee-module-23485-fr.pdf#page=5',
  alg2025:
    'https://www.mfa.gov.dz/fr/announcements/statement-of-the-ministry-of-foreign-affairs-embassy-of-france-14042025',
  fr2025: 'https://www.elysee.fr/emmanuel-macron/2026/05/07/communique-algerie',
  alg2026:
    'https://www.elysee.fr/emmanuel-macron/2026/05/12/le-president-de-la-republique-a-charge-la-ministre-deleguee-aupres-de-la-ministre-des-armees-et-des-anciens-combattants-mme-alice-rufo-de-se-rendre-en-algerie-ce-8-mai',
  lisbon: 'https://www.consilium.europa.eu/en/documents/treaties-agreements/agreement/?docLanguage=en&id=2007133',
  eu2015: 'https://data.consilium.europa.eu/doc/document/ST-14156-2015-INIT/en/pdf#page=5',
}

export type Entry = {
  year: number
  label: string
  text: string
  citation: string
  url: string
  extra?: [string, string]
}

// Only membership dates are generalized across members. No inferred affinity,
// bilateral deployments or extensions of old votes to successor governments.
function membership(rows: Record<number, string>) {
  return new Map(Object.entries(rows).flatMap(([date, list]) => list.split(' ').map((code) => [code, +date] as const)))
}
export const NATO = membership({
  1949: 'BEL CAN DNK FRA ISL ITA LUX NLD NOR PRT GBR USA',
  1952: 'GRC TUR',
  1955: 'DEU',
  1982: 'ESP',
  1999: 'CZE HUN POL',
  2004: 'BGR EST LVA LTU ROU SVK SVN',
  2009: 'ALB HRV',
  2017: 'MNE',
  2020: 'MKD',
  2023: 'FIN',
  2024: 'SWE',
})
export const EU = membership({
  1958: 'BEL FRA DEU ITA LUX NLD',
  1973: 'DNK IRL GBR',
  1981: 'GRC',
  1986: 'PRT ESP',
  1995: 'AUT FIN SWE',
  2004: 'CYP CZE EST HUN LVA LTU MLT POL SVK SVN',
  2007: 'BGR ROU',
  2013: 'HRV',
})

const germany: Entry[] = [
  {
    year: 1963,
    label: 'Élysée Treaty',
    text: 'Charles de Gaulle and Konrad Adenauer signed the Franco-German cooperation treaty on 22 January.',
    citation: 'Élysée archives',
    url: references.elysee,
  },
  {
    year: 2019,
    label: 'Treaty of Aachen signed',
    text: 'Emmanuel Macron and Angela Merkel signed the cooperation and integration treaty on 22 January.',
    citation: 'France Diplomatie',
    url: references.aachen,
  },
  {
    year: 2020,
    label: 'Treaty of Aachen in force',
    text: 'Article 4 calls for mutual assistance, including military means, in case of armed attack on their territories.',
    citation: 'Article 4',
    url: references.treaty,
    extra: ['Entry into force', references.aachen],
  },
  {
    year: 2024,
    label: 'Defence and Security Council',
    text: 'The two governments pledged to coordinate military assistance to Ukraine.',
    citation: 'Council conclusions',
    url: references.de2024,
  },
  {
    year: 2026,
    label: 'Nuclear policy talks',
    text: 'Macron and Merz announced a bilateral steering group on deterrence and strategic cooperation.',
    citation: 'Joint declaration',
    url: references.de2026,
  },
]
const algeria: Entry[] = [
  {
    year: 1962,
    label: 'Évian Accords',
    text: 'French officials and the National Liberation Front negotiated the accords signed on 18 March, ahead of Algerian independence.',
    citation: 'Diplomatic archives',
    url: references.evian,
  },
  {
    year: 2005,
    label: 'EU–Algeria Association Agreement',
    text: 'The agreement signed in 2002 entered into force on 1 September. France participates as an EU member.',
    citation: 'EU delegation',
    url: references.trade,
  },
  {
    year: 2022,
    label: 'Algiers Declaration',
    text: 'The presidents proposed joint work by historians and greater access to archives.',
    citation: 'Joint declaration',
    url: references.algiers,
  },
  {
    year: 2024,
    label: 'Western Sahara',
    text: 'France backed Moroccan sovereignty. Algeria objected and withdrew its ambassador to France.',
    citation: 'Algerian foreign ministry',
    url: references.alg2024,
    extra: ['French presidency', references.fr2024],
  },
  {
    year: 2025,
    label: 'Diplomatic expulsions',
    text: 'Algeria ordered twelve French staff to leave in April. France announced the reciprocal expulsion of twelve Algerian staff.',
    citation: 'Algeria · 14 April',
    url: references.alg2025,
    extra: ['France · 15 April', references.fr2025],
  },
  {
    year: 2026,
    label: 'Consular cooperation',
    text: 'In May the French presidency reported that consular cooperation had resumed.',
    citation: 'French presidency',
    url: references.alg2026,
  },
]

export function diplomacy({ id, partner }: { id: string; partner: string }) {
  const pair = pairKey({ id, partner })
  const notes = [...(pair === 'DEUFRA' ? germany : pair === 'DZAFRA' ? algeria : [])]
  const fromNato = Math.max(NATO.get(id) ?? Infinity, NATO.get(partner) ?? Infinity)
  if (Number.isFinite(fromNato))
    notes.push({
      year: fromNato,
      label: 'Both in NATO',
      text: 'Article 5 treats a covered armed attack on one ally as an attack on all. Each ally chooses the assistance it considers necessary.',
      citation: 'North Atlantic Treaty',
      url: references.north,
      extra: ['Accessions', references.nato],
    })
  const fromEU = Math.max(2009, EU.get(id) ?? Infinity, EU.get(partner) ?? Infinity)
  if (Number.isFinite(fromEU)) {
    notes.push({
      year: fromEU,
      label: 'EU mutual assistance',
      text: 'Article 42(7) calls for aid to an EU member facing armed aggression on its territory. It preserves specific national security policies.',
      citation: 'Article 42(7)',
      url: references.euAid,
      extra: fromEU === 2009 ? ['Lisbon Treaty', references.lisbon] : ['EU accessions', references.eu],
    })
    if (id === 'FRA' || partner === 'FRA')
      notes.push({
        year: 2015,
        label: 'France invokes Article 42(7)',
        text: 'After the Paris attacks, EU ministers unanimously agreed to assist France.',
        citation: 'Council minutes',
        url: references.eu2015,
      })
    if (id === 'GBR' || partner === 'GBR')
      notes.push({
        year: 2020,
        label: 'United Kingdom leaves the EU',
        text: 'The UK ceased to be an EU member on 31 January. The bilateral trade series follows the separate transition timetable.',
        citation: 'EU Council',
        url: references.exit,
      })
  }
  return notes.sort((a, b) => b.year - a.year)
}
