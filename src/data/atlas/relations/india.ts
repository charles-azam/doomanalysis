import type { NationalReturn, PartySeats } from './national.ts'
import tally from './india-tally.json' with { type: 'json' }

export const indianElection = 'IN-LC01-E20240419'
export const commission = {
  ...tally,
  report: 'https://data.gov.in/catalog/general-election-lok-sabha-2024-statistical-reports-data',
  kerala:
    'https://www.ceo.kerala.gov.in/ceokerala/ceo-cms/uploads/newsupdates/ge2024-candidate-wise-results-20240606165121151554.pdf#page=5',
  abstain: 'https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page98.html',
  eligible:
    'https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/35-National_level_elector_candidate_summary20241225123342.pdf',
  counts:
    'https://www.eci.gov.in/eci-backend/public/all_files/GE-2024-statistical-report/18-Party-Wise-Seat-Won-%26-Valid-Votes-Polled-in-Each-State20241225122255.pdf',
  licence: 'https://www.meity.gov.in/static/uploads/2024/02/Gazette-Notification_OpenDataLicense_13.02.2017.pdf#page=5',
}

// Commission codes from reports 18, 20, 21 and 33. Preserve punctuation and case.
// KEC and KEC(M) entered separate candidates for the same seat. SHSUBT and SHS
// likewise stand for two distinct parties, both called Shiv Sena in Parline.
export const partyNames: Record<string, string> = {
  BJP: 'Bharatiya Janata Party',
  INC: 'Indian National Congress',
  SP: 'Samajwadi Party',
  AITC: 'All India Trinamool Congress',
  DMK: 'Dravida Munnetra Kazhagam',
  TDP: 'Telugu Desam Party',
  'JD(U)': 'Janata Dal (United)',
  SHSUBT: 'Shiv Sena (Uddhav Balasaheb Thackeray)',
  NCPSP: 'Nationalist Congress Party – Sharadchandra Pawar',
  SHS: 'Shiv Sena',
  LJPRV: 'Lok Janshakti Party (Ram Vilas)',
  YSRCP: 'Yuvajana Sramika Rythu Congress Party',
  RJD: 'Rashtriya Janata Dal',
  'CPI(M)': 'Communist Party of India (Marxist)',
  IUML: 'Indian Union Muslim League',
  AAAP: 'Aam Aadmi Party',
  JMM: 'Jharkhand Mukti Morcha',
  JnP: 'Janasena Party',
  'CPI(ML)(L)': 'Communist Party of India (Marxist–Leninist) Liberation',
  'JD(S)': 'Janata Dal (Secular)',
  VCK: 'Viduthalai Chiruthaigal Katchi',
  CPI: 'Communist Party of India',
  RLD: 'Rashtriya Lok Dal',
  JKN: 'Jammu & Kashmir National Conference',
  UPPL: 'United People’s Party, Liberal',
  AGP: 'Asom Gana Parishad',
  HAMS: 'Hindustani Awam Morcha (Secular)',
  KEC: 'Kerala Congress',
  RSP: 'Revolutionary Socialist Party',
  NCP: 'Nationalist Congress Party',
  VOTPP: 'Voice of the People Party',
  ZPM: 'Zoram People’s Movement',
  SAD: 'Shiromani Akali Dal',
  RLTP: 'Rashtriya Loktantrik Party',
  BHRTADVSIP: 'Bharat Adivasi Party',
  SKM: 'Sikkim Krantikari Morcha',
  MDMK: 'Marumalarchi Dravida Munnetra Kazhagam',
  ASPKR: 'Aazad Samaj Party (Kanshi Ram)',
  ADAL: 'Apna Dal (Soneylal)',
  AJSUP: 'AJSU Party',
  AIMIM: 'All India Majlis-E-Ittehadul Muslimeen',
  IND: 'Independents',
  'KEC(M)': 'Kerala Congress (M)',
  BSP: 'Bahujan Samaj Party',
  NPEP: 'National People’s Party',
  BJD: 'Biju Janata Dal',
  ADMK: 'All India Anna Dravida Munnetra Kazhagam',
  BHRS: 'Bharat Rashtra Samithi',
  DMDK: 'Desiya Murpokku Dravida Kazhagam',
}
const parties: PartySeats[] = Object.entries(tally.parties).map(([code, [seats]]) => [
  code,
  code === 'IND' ? partyNames.IND : partyNames[code] + ' (' + code + ')',
  seats,
])

export const lokSabha: NationalReturn = {
  turnout: {
    source: 'Election Commission',
    url: tally.national,
    registered: tally.electors,
    voters: tally.ballots,
    secondary: {
      label: 'Voter count',
      field: 'voters',
      url: 'https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page89.html',
    },
    note: 'The 542 contested constituencies determine turnout. Surat elected its member unopposed.',
  },
  votes: {
    source: 'Election Commission',
    url: tally.detailed,
    ballot: 'Candidate votes',
    valid: tally.valid,
    values: Object.fromEntries(Object.entries(tally.parties).map(([code, [, votes]]) => [code, votes])),
    note: 'The commission excludes “None of the above” from valid candidate votes. Independent candidates are grouped here.',
  },
  seats: {
    source: 'Election Commission',
    url: tally.detailed,
    total: 543,
    parties,
  },
}
