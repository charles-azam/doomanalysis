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
  secondary?: { label: string; url: string; field?: 'voters' | 'registered' }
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
  'NL-LC01-E20251029': {
    votes: {
      source: 'Electoral Council',
      url: 'https://zoek.officielebekendmakingen.nl/stcrt-2025-39501.html',
      ballot: 'List votes',
      valid: 10571990,
      values: {
        'nl-democrats_66_d66': 1790634,
        'nl-party_freedom_pvv': 1760966,
        'nl-peoples_party_freedom_and_democracy_vvd': 1505829,
        'nl-green-left-labour-party-(pvda)': 1352163,
        'nl-christian_democratic_appeal_cda': 1246874,
        'nl-ja21': 628517,
        'nl-forum_democracy_fvd': 480393,
        'nl-boerburgerbeweging_bbb_': 279916,
        'nl-christian_union_cu': 201361,
        'nl-denk': 250368,
        'nl-party_animals_pvdd': 219371,
        'nl-reformed_political_party_sgp': 238093,
        'nl-socialist_party_sp': 199585,
        'nl-party_over_50_50plus': 151053,
        'nl-volt': 116468,
      },
    },
  },
  'AT-LC01-E20240929': {
    votes: {
      source: 'Interior Ministry',
      url: 'https://www.bmi.gv.at/412/nationalratswahlen/nationalratswahl_2024/start.html',
      ballot: 'National Council votes',
      valid: 4882888,
      values: {
        'at-freedom_party_fp': 1408512,
        'at-peoples_party___vp': 1282734,
        'at-social_democratic_party_sp': 1032233,
        'at-neos_new_austria_neos': 446379,
        'at-greens': 402109,
      },
    },
  },
  'PL-LC01-E20231015': {
    votes: {
      source: 'National Electoral Commission',
      url: 'https://sejmsenat2023.pkw.gov.pl/sejmsenat2023/statics/PKW_AKTUALNOSCI/uploaded_files/1697617008_obwieszczenie-sejm.pdf#page=2',
      ballot: 'Sejm lists',
      valid: 21596674,
      values: {
        'pl-law_and_justice_pis': 7640854,
        'pl-civic_coalition_ko_': 6629402,
        'pl-third_way': 3110670,
        'pl-the_new_left_nowa_lewica_': 1859018,
        'pl-confederation_liberty_and_independence_kwin_': 1547364,
      },
    },
  },
  'NO-LC01-E20250908': {
    votes: {
      source: 'Statistics Norway',
      url: 'https://www.ssb.no/valg/stortingsvalg/statistikk/stortingsvalet/',
      ballot: 'Party votes',
      valid: 3219888,
      values: {
        'no-labour_party': 902296,
        'no-progress_party': 767903,
        'no-conservative_party': 471602,
        'no-socialist_left_party': 181192,
        'no-center_party': 179994,
        'no-red_party': 171342,
        'no-green_party': 152782,
        'no-christian_democratic_party': 135230,
        'no-liberal_party': 118941,
      },
      note: 'Table 4 gives party votes. Turnout also counts 26,430 blank ballots and 5,510 rejected ballots.',
    },
  },
  'PT-LC01-E20250518': {
    turnout: {
      source: 'National Elections Commission',
      url: 'https://diariodarepublica.pt/dr/legislacao-consolidada/mapa-oficial/2025-924052233',
      voters: 6319969,
      registered: 10848816,
      note: 'The official table, revised 8 July, includes both constituencies abroad.',
    },
    votes: {
      source: 'National Elections Commission',
      url: 'https://diariodarepublica.pt/dr/legislacao-consolidada/mapa-oficial/2025-924052233',
      ballot: 'List votes',
      valid: 6059321,
      values: {
        'pt-social_democratic_party_ppdpsd_democratic_and_social_centre_peoples_party_cds_pp': 1971602,
        'pt-enough_ch_': 1438554,
        'pt-socialist_party_ps': 1442546,
        'pt-liberal_initiative_il_': 338974,
        'pt-livre_l_': 257291,
        'pt-communist_party_green_coalition_pcp_pev': 183686,
        'pt-social_democratic_party_ppd_psd_democratic_and_social_centre_people_s_party_cds_pp_people_s_monarchist_party_ppm_': 36886,
        'pt-left_bloc_be': 125808,
        'pt-party_people_animals_and_nature_pan': 86930,
        'pt-together-for-the-people-(jpp)': 20900,
      },
      note: 'The two PSD-led lists appear separately in the official results.',
    },
  },
  'FI-LC01-E20230402': {
    turnout: {
      source: 'Statistics Finland',
      url: 'https://pxdata.stat.fi/PXWeb/pxweb/en/StatFin/StatFin__evaa/13sx.px',
      voters: 3110038,
      registered: 4540437,
      note: 'StatFin includes voters abroad. The IPU register matches the resident electorate. StatFin counts 3,078,010 voters among those residents.',
    },
    votes: {
      source: 'Statistics Finland',
      url: 'https://pxdata.stat.fi/PXWeb/pxweb/en/StatFin/StatFin__evaa/13sw.px',
      ballot: 'Party votes',
      valid: 3095604,
      values: {
        'fi-national_coalition_party_kok': 644555,
        'fi-finns_party_ps': 620981,
        'fi-social_democratic_party_sdp': 617552,
        'fi-center_party_kesk': 349640,
        'fi-greens_0': 217795,
        'fi-left_alliance_vas': 218430,
        'fi-swedish_people_s_party_of_finland': 133518,
        'fi-christian_democrats_kd': 130694,
        'fi-movement_now_liike_nyt_': 74995,
      },
      note: 'The single seat under “Others” has no matching national party vote.',
    },
  },
  'AU-LC01-E20250503': {
    votes: {
      source: 'Australian Electoral Commission',
      url: 'https://results.aec.gov.au/31496/Website/HouseStateFirstPrefsByParty-31496-NAT.htm',
      ballot: 'First preferences',
      valid: 15490236,
      values: {
        'au-australian_labor_party_alp': 5354138,
        'au-liberal_national_coalition': 3205216 + 1099623 + 588778 + 35785,
        'au-greens_0': 1889977,
        'au-centre_alliance': 37453,
        'au-katters_australian_party': 51775,
        'au-independents': 1126051,
      },
      note: 'The coalition combines Liberal, Queensland LNP, Nationals and NT Country Liberal votes. Seats reflect preference transfers.',
    },
  },
  'NZ-LC01-E20261107': {
    turnout: {
      source: 'Electoral Commission',
      url: 'https://elections.nz/media-and-news/2026/2026-general-election-official-results',
      voters: 2931604,
      registered: 3796891,
      note: 'The official turnout count included 16,263 informal and 26,451 disallowed votes. IPU used the valid party total before recounts.',
      secondary: {
        label: 'Election day register',
        field: 'registered',
        url: 'https://elections.nz/media-and-news/2026/2026-general-election-preliminary-results',
      },
    },
    votes: {
      source: 'Electoral Commission',
      url: 'https://www.electionresults.govt.nz/electionresults_2026/',
      ballot: 'Party votes',
      valid: 2888910,
      values: {
        'nz-national_party': 819014,
        'nz-labour_party': 863241,
        'nz-green_party_0': 406365,
        'nz-act_new_zealand': 304521,
        'nz-new_zealand_first': 277568,
        'nz-opportunity-party': 175097,
        'nz-te-pati-maori': 18310,
      },
      note: 'The 8 December recount added 20 valid party votes. Seats include 71 electorates and 59 list seats.',
    },
  },
  'SG-LC01-E20250503': {
    turnout: {
      source: 'Elections Department',
      url: 'https://www.eld.gov.sg/press/2025/Media%20Release%20on%20Total%20Votes%20Cast%20for%20GE2025.pdf',
      voters: 2438610,
      registered: 2627026,
      note: 'The final count adds 9,329 overseas ballots. The electorate excludes Marine Parade–Braddell Heights.',
      secondary: {
        label: 'Constituencies',
        url: 'https://www.eld.gov.sg/finalresults2025.html',
      },
    },
    votes: {
      source: 'Elections Department',
      url: 'https://www.eld.gov.sg/press/2025/Media%20Release%20on%20Total%20Votes%20Cast%20for%20GE2025.pdf#page=2',
      ballot: 'Contested divisions',
      valid: 2395665,
      values: {
        'sg-peoples_action_party_pap_0': 1570803,
        'sg-workers_party_wps': 359161,
      },
      note: 'Votes cover the 32 contested divisions. The PAP also won all five seats in uncontested Marine Parade–Braddell Heights.',
    },
  },
  'SN-LC01-E20241117': {
    votes: {
      source: 'Constitutional Council',
      url: 'https://conseilconstitutionnel.sn/wp-content/uploads/2026/10/20E2024-Cc.pdf#page=2',
      ballot: 'List votes',
      valid: 3623633,
      values: {
        'sn-pastef-party': 1991770,
        'sn-coalition-takku-wallu-senegal': 531466,
        'sn-coalition-jamm-ak-njarin': 330865,
        'sn-coalition-samm-sa-kaddu': 222060,
        'sn-coalition-la-marche-des-territoires-andu-nawle': 47636,
        'sn-senegaal-kese': 25822,
        'sn-coalition-pole-alternatif-3eme-voie-kiraay-ak-natangue': 26775,
        'sn-coalition-and-ci-koolute-nguir-senegal-(aks)': 21391,
        'sn-coalition-and-bessal-senegal': 20765,
        'sn-coalition-farlu': 28303,
        'sn-coalition-sopi-senegal': 22991,
        'sn-entite-independante-les-nationalistes-jel-linu-moom': 26876,
      },
      note: 'PASTEF won 29 seats from the national list and 101 in departmental races.',
    },
  },
  'IL-LC01-E20261027': {
    votes: {
      source: 'Central Elections Committee',
      url: 'https://votes26.bechirot.gov.il/',
      ballot: 'Knesset lists',
      valid: 5691426,
      values: {
        'il-likud': 1167591,
        'il-yashar': 913629,
        'il-beyachad-(together)': 532018,
        'il-joint_list_hadash_ta_al_balad_': 500755,
        'il-democratim-(democrats)': 366278,
        'il-ra-am': 337720,
        'il-yisrael_beiteinu': 337450,
        'il-otzma-yehudit': 326793,
        'il-united_torah_judaism_yahadut_hatorah': 312632,
        'il-shas': 299533,
        'il-religious_zionism': 290549,
      },
    },
  },
  'ID-LC01-E20240214': {
    turnout: {
      source: 'Election Commission',
      url: 'https://www.kpu.go.id/dmdocument/1759822082Lembar%20Fakta%20KPU%20edisi%201%20OKE.pdf#page=5',
      voters: 167677138,
      registered: 204807222,
      note: 'The DPR count includes 15,883,845 invalid ballots. IPU’s voter figure matches valid votes in the simultaneous presidential election.',
      secondary: {
        label: 'Voter register',
        field: 'registered',
        url: 'https://www.kpu.go.id/dmdocument/1759822082Lembar%20Fakta%20KPU%20edisi%201%20OKE.pdf#page=2',
      },
    },
    votes: {
      source: 'Election Commission',
      url: 'https://www.kpu.go.id/dmdocument/1759822082Lembar%20Fakta%20KPU%20edisi%201%20OKE.pdf#page=5',
      ballot: 'DPR party votes',
      valid: 151793293,
      values: {
        'id-indonesian_democratic_party_struggle_pdi_p': 25384673,
        'id-party_of_functional_groups_golkar_': 23208488,
        'id-great_indonesia_movement_gerindra_': 20071345,
        'id-national_democratic_party_nasdem_': 14660328,
        'id-national_awakening_party_pkb': 16115358,
        'id-prosperous_justice_party_pks': 12781241,
        'id-national_mandate_party_pan': 10984639,
        'id-democratic_party_pd': 11283053,
      },
      note: 'Eight parties reached the 4% national threshold for seats.',
    },
  },
  'MX-LC01-E20240602': {
    turnout: {
      source: 'National Electoral Institute',
      url: 'https://repositoriodocumental.ine.mx/xmlui/bitstream/handle/123456789/176480/JGEex202409-02-ap-2-1.pdf#page=5',
      voters: 58936313,
      note: 'The district count exceeds IPU’s voter figure. The proportional ballot has another total. No matching district roll is available here, so turnout is omitted.',
    },
    votes: {
      source: 'National Electoral Institute',
      url: 'https://repositoriodocumental.ine.mx/xmlui/bitstream/handle/123456789/176480/JGEex202409-02-ap-2-1.pdf#page=12',
      ballot: 'District votes',
      valid: 56728622,
      values: {
        'mx-national_regeneration_movement_morena': 24058979,
        'mx-green_party_mexico_pvem': 4963984,
        'mx-national_action_party_pan': 9950206,
        'mx-labour_party_pt': 3235206,
        'mx-institutional_revolutionary_party_pri': 6573642,
        'mx-citizens_movement_mc': 6432743,
        'mx-democratic_revolutionary_party_prd': 1441850,
        'mx-independents': 72012,
      },
      note: 'District totals exclude null votes and unregistered candidates. Seats combine district and proportional results.',
    },
  },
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
    votes: {
      source: 'Electoral Commission',
      url: southAfricanBook + 'Results%20Report/National.pdf',
      ballot: 'National ballot',
      valid: 16077342,
      values: {
        anc: 6459284,
        da: 3506855,
        mk: 2344291,
        eff: 1529914,
        ifp: 618208,
        pa: 330416,
        as: 192329,
        vf: 219052,
        acdp: 96571,
        udm: 78444,
        atm: 63554,
        aj: 39068,
        bosa: 65919,
        ncc: 37423,
        rise: 67970,
        good: 29500,
        pac: 36710,
        uat: 35678,
      },
    },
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
      secondary: {
        label: 'Voter count',
        field: 'voters',
        url: 'https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page89.html',
      },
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
