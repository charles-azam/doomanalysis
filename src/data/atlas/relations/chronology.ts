import { pairKey } from '../../../model/relations/pairs.ts'

// The source register, reporting geography and names used in a place picker
// may refer to different units in the same year. These notes describe that
// difference. They never assign a predecessor roll call to a successor.
type Note = { text: string; source: string }
type Period = Note & { places: string[]; end: number; start?: number; voting?: boolean }
const historical: Period[] = [
  {
    places: ['DEU'],
    end: 1990,
    voting: true,
    text: 'German agreements and posts before unification concern the Federal Republic. The UN series here begins with united Germany in 1990.',
    source: 'https://www.un.org/en/node/122874',
  },
  {
    places: ['DZA'],
    end: 1962,
    text: 'The trade series includes the territory of Algeria before independence in 1962.',
    source: 'https://treaties.un.org/doc/Publication/UNTS/Volume%20507/volume-507-I-7395-English.pdf',
  },
  {
    places: ['RUS'],
    end: 1991,
    voting: true,
    text: 'Russia continued the Soviet Union’s UN membership in December 1991. The Soviet roll calls remain separate.',
    source: 'https://www.un.org/en/node/122895',
  },
  {
    places: ['UKR', 'BLR'],
    end: 1991,
    voting: true,
    text: 'The Ukrainian and Byelorussian Soviet republics each held their own UN seat from 1945.',
    source: 'https://research.un.org/en/unmembers/currentmembers',
  },
  {
    places: ['CZE', 'SVK'],
    end: 1992,
    voting: true,
    text: 'Czechoslovakia dissolved at the end of 1992. Its UN votes belong to neither successor in this comparison.',
    source: 'https://www.un.org/en/about-us/member-states/czechoslovakia',
  },
  {
    places: ['SRB', 'MNE'],
    end: 2006,
    voting: true,
    text: 'Earlier trade figures use economic territories. Separate UN voting records here start in 2006, after the Serbia and Montenegro union ended.',
    source: 'https://treaties.un.org/pages/historicalinfo.aspx',
  },
  {
    places: ['YEM'],
    end: 1990,
    voting: true,
    text: 'The UN recorded Yemen and Democratic Yemen separately before unification on 22 May 1990. The earlier series shown here is Yemen’s.',
    source: 'https://www.un.org/en/about-us/member-states/yemen',
  },
  {
    places: ['VNM'],
    end: 1976,
    text: 'The IMF trade series includes earlier Vietnamese reporting units. The two states united on 2 July 1976.',
    source: 'https://digitallibrary.un.org/record/878226',
  },
  {
    places: ['TZA'],
    end: 1964,
    voting: true,
    text: 'The UN recorded Tanganyika and Zanzibar separately before their union in April 1964.',
    source: 'https://www.un.org/en/about-us/member-states/united-republic-of-tanzania',
  },
  {
    places: ['EGY', 'SYR'],
    start: 1958,
    end: 1961,
    voting: true,
    text: 'Egypt and Syria shared the United Arab Republic’s UN seat in 1958–61. The source indexes it under Egypt. Separate Syrian votes resume in October 1961.',
    source: 'https://www.un.org/en/node/122868',
  },
  {
    places: ['EGY'],
    start: 1962,
    end: 1970,
    voting: true,
    text: 'The record under Egypt still uses the name United Arab Republic. Syria had resumed separate UN membership in 1961.',
    source: 'https://www.un.org/en/node/122868',
  },
  {
    places: ['CHN', 'TWN'],
    end: 1971,
    voting: true,
    text: 'China’s UN seat changed representation on 25 October 1971. The voting file keeps one China code across the change.',
    source: 'https://ask.un.org/faq/320138',
  },
  {
    places: ['TWN'],
    end: 1949,
    text: 'ATOP assigns Republic of China agreements to its Taiwan code. The government relocated to Taipei in December 1949.',
    source: 'https://history.state.gov/historicaldocuments/frus1949v08/d852',
  },
  {
    places: ['SGP'],
    end: 1965,
    text: 'Earlier economic and diplomatic observations predate Singapore’s separation from Malaysia in 1965.',
    source: 'https://www.nlb.gov.sg/main/article-detail?cmsuuid=efec06b8-45e1-439e-8c9f-cd6c00cc5149',
  },
  {
    places: ['IND'],
    end: 1947,
    voting: true,
    text: 'India retained its founding UN membership at independence in 1947.',
    source: 'https://legal.un.org/ilc/documentation/english/a_cn4_150.pdf',
  },
]
export function boundaries({ id, partner, year }: { id: string; partner: string; year: number }) {
  return historical.filter(
    (r) => (r.places.includes(id) || r.places.includes(partner)) && year <= r.end && year >= (r.start ?? 1946),
  )
}

const federal: Record<string, [date: string, source: string]> = {
  CZEFRA: ['3 April 1992', 'https://mzv.gov.cz/jnp/cz/encyklopedie_statu/evropa/francie/smlouvy/index.html'],
  AUTCZE: [
    '14 April 1992',
    'https://mzv.gov.cz/vienna/cz/cesko_rakouske_vztahy/bilateralni_dohody/bilateralni_smlouvy.html',
  ],
  CZEHUN: ['21 January 1991', 'https://mzv.gov.cz/jnp/cz/encyklopedie_statu/evropa/madarsko/smlouvy/index.html'],
}
export const protocol = {
  signers: 'https://treaties.un.org/doc/Publication/UNTS/Volume%20858/v858.pdf#page=186',
  listing: 'https://rtais.wto.org/UI/PublicShowRTAIDCard.aspx?lang=1&redirect=1&rtaid=147',
  dates: 'https://treaties.un.org/pages/historicalinfo.aspx',
}
const cases: Record<string, Note> = {
  AUSNZL: {
    text: 'ATOP’s shared ANZUS entry stops in 1986. Australia and New Zealand reaffirmed their bilateral commitment on 6 December 2024.',
    source: 'https://www.defence.govt.nz/assets/publications/CDR-FINAL-Dec-2024.pdf#page=2',
  },
  NZLUSA: {
    text: 'The US suspended its treaty obligations toward New Zealand in September 1986. The Australian relationship has a separate history.',
    source: 'https://history.state.gov/milestones/1945-1952/anzus',
  },
  JPNUSA: {
    text: 'ATOP codes defence in one direction. Article V of the 1960 treaty addresses an attack on either party in territory under Japanese administration.',
    source: 'https://www.mofa.go.jp/na/st/page1we_000093.html',
  },
  ITAMLT: {
    text: 'ATOP’s defence entry ends in 1984. Malta’s treaty register separately lists Italy’s declaration on Maltese neutrality as effective.',
    source:
      'https://foreign.gov.mt/treaty/declaration-by-italy-on-the-neutrality-of-malta-and-first-financial-protocol/',
  },
  BHRCAN: {
    text: 'The agreement covers a Canadian deployment in Bahrain. Its terms link expiry of most provisions to the departure of Canadian forces.',
    source: 'https://www.treaty-accord.gc.ca/text-texte.aspx?id=101041',
  },
  CZESVK: {
    text: 'The two republics signed in November 1992, before independence. Their treaty entered into force on 1 July 1993.',
    source: 'https://www.slov-lex.sk/ezbierky/pravne-predpisy/SK/ZZ/1993/212/',
  },
  RUSUKR: {
    text: 'The treaty signed on 31 May 1997 ended on 1 April 2019, after the last ATOP 3.0 observation.',
    source: 'https://treaties.un.org/doc/Publication/Monthly%20Statement/2018/10/monstate.PDF#page=31',
  },
}
export function archiveNote({ id, partner }: { id: string; partner: string }): Note | undefined {
  const key = pairKey({ id, partner })
  const original = federal[key]
  if (original)
    return {
      text:
        'DCAD assigns the agreement of ' +
        original[0] +
        ' to Czechia. The Czech foreign ministry identifies the federal Czechoslovak ministry as signatory, so we omit it here.',
      source: original[1],
    }
  return cases[key]
}
