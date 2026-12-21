// Selected matching returns. Keep each government's ballot, denominator and
// source URL beside its unrounded counts. Keys refer to Parline's election
// records and party codes. A missing party share stays missing.
export type PartySeats = [code: string, name: string, seats: number]
type Participation = {
  source: string
  url: string
  voters: number
  registered?: number
  rate?: number
  note?: string
  secondary?: { label: string; url: string }
}
type VoteList = {
  source: string
  url: string
  ballot: string
  valid?: number
  // If valid is set, these are raw votes. Otherwise the source publishes percentages.
  values: Record<string, number>
  note?: string
}
export type NationalReturn = {
  turnout?: Participation
  votes?: VoteList
  seats?: { source: string; url: string; parties: PartySeats[]; total: number }
  note?: string
}
const frenchBook =
  'https://static.data.gouv.fr/resources/elections-legislatives-des-30-juin-et-7-juillet-2024-resultats-definitifs-du-1er-tour/20240710-171459/resultats-definitifs-france-entiere.xlsx'
const germanBook = 'https://www.bundeswahlleiterin.de/en/bundestagswahlen/2025/ergebnisse/bund-99.html'
const canadianBook = 'https://www.elections.ca/res/rep/off/ovrGE45/62/'
const britishBook = 'https://electionresults.parliament.uk/general-elections/6'
const namibianBook = 'https://www.ecn.na/wp-content/uploads/2025/07/ECN_2024-NPA_Report_Latest_Lower-Version.pdf'
const lebaneseBook =
  'https://www.eeas.europa.eu/sites/default/files/documents/EU%20EOM%20Lebanon%202022%20Final%20report%20English.pdf'
const southAfricanBook = 'https://results.elections.org.za/home/NPEPublicReports/1334/National%20Ballot/'
export const returns: Record<string, NationalReturn> = {
  'FR-LC01-E20240630': {
    turnout: {
      source: 'Interior Ministry',
      url: frenchBook,
      voters: 32908657,
      registered: 49332709,
      secondary: {
        label: 'Data catalogue',
        url: 'https://www.data.gouv.fr/datasets/elections-legislatives-des-30-juin-et-7-juillet-2024-resultats-definitifs-du-1er-tour',
      },
    },
    votes: {
      source: 'Interior Ministry',
      url: frenchBook,
      ballot: 'First-round votes',
      valid: 32057946,
      note: 'The ministry groups candidates by political label. Seats cover both rounds.',
      values: {
        'fr-new-popular-front-(nfp)-ug': 8971581,
        'fr-ensemble_presidential_majority_': 6425707,
        'fr-national_rally_rn_': 9379092,
        'fr-republicans_lr': 2106166,
        'fr-other_parties_right_dvd': 1172482,
        'fr-union-of-the-far-right': 1251125,
        'fr-other_left_wing_parties_dvg': 490898,
        'fr-regionalist_reg': 334372,
        'fr-other_parties_of_the_centre': 391423,
        'fr-horizons-(hor)': 231667,
        'fr-union-of-democrats-and-independents-(udi)': 163072,
        'fr-socialist_party_ps': 29242,
        'fr-ecologist_eco': 182478,
        'fr-far_right_exd': 59679,
        'fr-others_div': 142871,
      },
    },
  },
  'DE-LC01-E20250223': {
    turnout: { source: 'Federal Returning Officer', url: germanBook, voters: 49928653, registered: 60510631 },
    votes: {
      source: 'Federal Returning Officer',
      url: germanBook,
      ballot: 'Second votes',
      valid: 49649512,
      note: 'Second votes determine party strength. First votes choose constituency candidates.',
      values: {
        'de-christian_democratic_union_cdu': 11196374,
        'de-alternative_germany_afd': 10328780,
        'de-social_democratic_party_spd': 8149124,
        'de-green_party': 5762380,
        'de-left_party_die_linke': 4356532,
        'de-christian_social_union_bavaria_csu': 2964028,
        'de-ssw': 76138,
      },
    },
  },
  'LB-LC01-E20180506': {
    turnout: {
      source: 'EU election observers',
      url: 'https://www.eeas.europa.eu/sites/default/files/final_report_eu_eom_lebanon_2018_english_17_july_2018.pdf#page=79',
      voters: 1861203,
      registered: 3746675,
      note: 'The 15 district registers and ballots in Annex 6 add up to these national counts.',
    },
    note: 'Voters chose district lists. Parline groups seats by parliamentary bloc.',
  },
  'LB-LC01-E20220515': {
    turnout: {
      source: 'EU election observers',
      url: lebaneseBook + '#page=46',
      voters: 1951683,
      registered: 3967507,
      secondary: { label: 'District returns', url: lebaneseBook + '#page=71' },
      note: 'Annex 4 counts 57,700 invalid ballots. IPU’s voter figure excludes them. The corrected register in the report gives 49.19% turnout.',
    },
    note: 'Parline reports parliamentary blocs on 23 June 2022. Voters chose district lists.',
  },
  'NA-LC01-E20241127': {
    turnout: {
      source: 'Electoral Commission',
      url: namibianBook + '#page=117',
      registered: 1449569,
      voters: 1108583,
      note: 'The National Assembly count includes 15,898 rejected ballots.',
      secondary: { label: 'National total', url: namibianBook + '#page=120' },
    },
    votes: {
      source: 'Electoral Commission',
      url: namibianBook + '#page=117',
      ballot: 'National Assembly',
      valid: 1092685,
      values: {
        'na-swapo_party': 583300,
        'na-independent-patriots-of-change-(ipc)': 220809,
        'na-affirmative-repositioning-(ar)': 72227,
        'na-landless_people_s_movement_lpm_': 56971,
        'na-popular_democratic_movement_pdm_': 59839,
        'na-united_democratic_front_udf': 16828,
        'na-all_peoples_party_app': 7219,
        'na-body-of-christ-party-(bcp)': 5763,
        'na-namibian_economic_freedom_fighters_neff_': 11743,
        'na-national-democratic-party-of-namibia-(ndp)': 6647,
        'na-national_unity_democratic_organisation_nudo': 10687,
        'na-republican_party_of_namibia_rp_': 10942,
        'na-swanu_of_namibia_swanu_': 11484,
      },
    },
  },
  'ZA-LC01-E20240529': {
    turnout: {
      source: 'Electoral Commission',
      url: southAfricanBook + 'Voter%20Turnout/National.pdf',
      registered: 27780670,
      voters: 16290760,
      note: 'The commission calculates turnout for completed voting districts. The full register lists 27,782,081 electors.',
    },
    seats: {
      source: 'Electoral Commission',
      url: southAfricanBook + 'Seat%20Calculation/National.pdf',
      total: 400,
      parties: [
        ['anc', 'African National Congress', 159],
        ['da', 'Democratic Alliance', 87],
        ['mk', 'uMkhonto weSizwe', 58],
        ['eff', 'Economic Freedom Fighters', 39],
        ['ifp', 'Inkatha Freedom Party', 17],
        ['pa', 'Patriotic Alliance', 9],
        ['as', 'ActionSA', 6],
        ['vf', 'Vryheidsfront Plus', 6],
        ['acdp', 'African Christian Democratic Party', 3],
        ['udm', 'United Democratic Movement', 3],
        ['atm', 'African Transformation Movement', 2],
        ['aj', 'Al Jama-ah', 2],
        ['bosa', 'Build One South Africa with Mmusi Maimane', 2],
        ['ncc', 'National Coloured Congress', 2],
        ['rise', 'Rise Mzansi', 2],
        ['good', 'GOOD', 1],
        ['pac', 'Pan Africanist Congress of Azania', 1],
        ['uat', 'United Africans Transformation', 1],
      ],
    },
    note: 'The National Assembly combines 200 regional and 200 national seats.',
  },
  'IN-LC01-E20240419': {
    turnout: {
      source: 'Election Commission',
      url: 'https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page93.html',
      rate: 66.1,
      voters: 646420869,
      secondary: { label: 'Voter count', url: 'https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page89.html' },
      note: 'The commission gives turnout directly for 542 contested constituencies. Surat was uncontested.',
    },
  },
  'CA-LC01-E20250428': {
    turnout: { source: 'Elections Canada', url: canadianBook + 'table3E.html', registered: 28731275, voters: 19811520 },
    votes: {
      source: 'Elections Canada',
      url: canadianBook + 'table8E.html',
      ballot: 'Constituency votes',
      valid: 19641663,
      values: {
        'ca-liberal_party': 8595488,
        'ca-conservative_party': 8113484,
        'ca-bloc_qu__b__cois_bq': 1236349,
        'ca-ndp_new_democratic_party_ndp_': 1234673,
        'ca-green_party': 238892,
      },
    },
  },
  'GB-LC01-E20240704': {
    turnout: {
      source: 'House of Commons',
      url: britishBook,
      registered: 48224212,
      voters: 28809340 + 116253,
      note: 'All ballots include 28,809,340 valid and 116,253 invalid votes. A valid-votes-only turnout uses the smaller numerator.',
    },
    votes: {
      source: 'House of Commons',
      url: britishBook,
      ballot: 'Constituency votes',
      valid: 28809340,
      values: {
        'gb-labour_party': 9708716,
        'gb-conservative_party': 6828925,
        'gb-liberal_democrats': 3519143,
        'gb-scottish_national_party': 724758,
        'gb-sinn_fein': 210891,
        'gb-democratic_unionist_party': 172058,
        'gb-reform-uk': 4117610,
        'gb-green_party_0': 1843124,
        'gb-plaid_cymru': 194811,
        'gb-social_democratic_and_labour_party_sdlp_': 86861,
        'gb-trade-unionist-voice': 48685,
        'gb-alliance_party': 117191,
        'gb-ulster-unionist-party': 94779,
      },
    },
  },
  'CH-LC01-E20231022': {
    votes: {
      source: 'Federal Statistical Office',
      url: 'https://dam-api.bfs.admin.ch/hub/api/dam/assets/31846318/master',
      ballot: 'National Council vote shares',
      note: 'The federal summary gives the five largest parties. It rounds vote shares to one decimal.',
      values: {
        'ch-swiss_peoples_party_svpudc': 27.9,
        'ch-socialist_party_spps': 18.3,
        'ch-centre_party': 14.1,
        'ch-fdpthe_liberals_fdpplr': 14.3,
        'ch-green_party_gpspes': 9.8,
      },
    },
  },
  'DK-LC01-E20260324': {
    votes: {
      source: 'Interior Ministry',
      url: 'https://www.valg.im.dk/valg/folketingsvalg/resultater-fra-seneste-folketingsvalg/',
      ballot: 'Denmark’s 175 seats',
      valid: 3567625,
      note: 'Four seats elected in Greenland and the Faroe Islands are outside this ballot.',
      values: {
        'dk-social_democratic_party': 779252,
        'dk-socialist_people_s_party_sf_': 413306,
        'dk-liberal_party_venstre': 361689,
        'dk-liberal_alliance': 334421,
        'dk-danish_peoples_party': 324518,
        'dk-moderates_m_': 274775,
        'dk-conservative_peoples_party': 270749,
        'dk-unity_list_red_green_alliance': 226037,
        'dk-social_liberal_party_rv': 207442,
        'dk-danish_democrats_': 205302,
        'dk-alternative': 91770,
        'dk-citizens-party-(bp)': 75928,
      },
    },
    note: 'These lists account for the 175 seats elected in Denmark. Four more are elected in Greenland and the Faroe Islands.',
  },
  'SE-LC01-E20260913': {
    votes: {
      source: 'Swedish Election Authority',
      url: 'https://resultat.val.se/val2026',
      ballot: 'Riksdag votes',
      valid: 6834413 - 66984,
      values: {
        'se-social_democratic_party_sap': 1895989,
        'se-moderate_party_m': 1343448,
        'se-sweden_democrats_sd': 1183248,
        'se-left_party_vp': 568781,
        'se-centre_party_cp': 475780,
        'se-christian_democrats_kd': 417490,
        'se-green_party_mpg': 414307,
        'se-liberal-party-(l)': 361187,
      },
    },
  },
}
