/** Sources are observations with dates. A mission, party and army are different actors.
 * The UN document number and PDF page stay visible on every historical entry. */
export type Citation = { label: string; href: string }
const source = (label: string, href: string): Citation => ({ label, href })
const library = 'https://digitallibrary.un.org/record/'
const un = (id: number, ref: string, page: number, name = ref) =>
  source(name + ' · p. ' + page, library + id + '/files/' + ref.replaceAll('/', '_') + '-EN.pdf#page=' + page)
const loc = (page: number) =>
  source(
    'Library of Congress · PDF ' + page,
    'https://tile.loc.gov/storage-services/master/frd/frdcstdy/le/lebanoncountryst00coll/lebanoncountryst00coll.pdf#page=' +
      page,
  )
const lebanese = (page: number) =>
  source(
    'Lebanon · 1996 · p. ' + page,
    'https://digitallibrary.un.org/record/232009/files/HRI_CORE_1_Add.27_Rev.1-EN.pdf#page=' + page,
  )
const secretary = (page: number) => un(532191, 'S/2004/777', page)
const report = (page: number) => un(4133236, 'S/2026/905', page)
const election = (page: number) => un(3990952, 'S/2022/749', page)
const doha = (page: number) => un(639813, 'S/2008/654', page)
const president = (page: number) => un(4082001, 'S/2025/254', page)
const hariri = (page: number) => un(3796985, 'S/2019/237', page)
const diab = un(3859643, 'S/2020/329', 2)
const mikati = un(3949314, 'S/2021/953', 8)
const talks = source(
  'UN Lebanon · 2020 · p. 7',
  'https://lebanon.un.org/sites/default/files/2021-11/2100336%20UNCT%20Annual%20Report%20-%20Lebanon%20-FINAL%20-%20WEB.pdf#page=7',
)
const chamber = (id: number) =>
  source('Lebanese Parliament · Arabic', 'https://lp.gov.lb/ContentRecordDetails?Id=' + id)
const pax = (id: number) => source('PA-X · ' + id, 'https://www.peaceagreements.org/agreements/' + id + '/')
const qana = un(212595, 'S/1996/337', 10)
const war = source('US Office of the Historian', 'https://history.state.gov/milestones/1981-1988/lebanon')
export const electionReports = {
  2018: 'https://www.eeas.europa.eu/sites/default/files/final_report_eu_eom_lebanon_2018_english_17_july_2018.pdf',
  2022: 'https://www.eeas.europa.eu/sites/default/files/documents/EU%20EOM%20Lebanon%202022%20Final%20report%20English.pdf',
}
export const eu = (year: keyof typeof electionReports, page: number) =>
  source('EU observers · PDF ' + page, electionReports[year] + '#page=' + page)

export const references = {
  agreement: 'https://ucdp.uu.se/downloads/fullpeace/Lebanon%2019900428.pdf',
  amended: lebanese(5).href,
  law: 'https://lp.gov.lb/backoffice/uploads/files/Lebanese%20%20Constitution-%20En.pdf',
  allocation: lebanese(2).href,
  council: un(4122686, 'S/2026/566', 11).href,
  polling: 'https://sage-elections.com/lebanon/',
  stationArchive: 'https://doi.org/10.7910/DVN/YGJR1L',
  pollingPaper: 'https://doi.org/10.1038/s41597-026-07869-x',
  bounds: 'https://data.humdata.org/dataset/cod-ab-lbn',
  saida:
    'https://documents1.worldbank.org/curated/en/781211468266437525/pdf/E29430v20EA0P101023020120Box365798B.pdf#page=26',
  syrian:
    'https://api.unhcr.org/population/v1/population/?yearFrom=1975&yearTo=2025&coa=LBN&coo=SYR&cf_type=ISO&limit=100',
  displacement:
    'https://api.unhcr.org/population/v1/population/?yearFrom=1975&yearTo=2025&coa=LBN&coo=LBN&cf_type=ISO&limit=100',
  definitions: 'https://www.unhcr.org/refugee-statistics/methodology/',
  registrations: 'https://data.unhcr.org/en/country/lbn',
  palestinian:
    'https://www.unrwa.org/sites/default/files/content/resources/palestinian_population_in_lebanon_div_snapshot_report_2025.pdf#page=7',
  swissLanguage: 'https://www.admin.ch/en/cantons-and-languages-in-the-federal-council',
  swissExecutive: 'https://www.admin.ch/en/federal-councillors-and-their-parties',
  groupNames: 'https://documents.un.org/api/symbol/access?l=en&s=A%2FHRC%2F39%2F65&t=pdf#page=3',
  actorNames: 'https://ucdp.uu.se/downloads/actor/ucdp-actor-261-csv.zip',
}

export type Period = {
  id: string
  short: string
  first: number
  last: number
  snapshot: number
  headline: string
  source: Citation
}

export const periods: Period[] = [
  {
    id: 'war',
    short: 'Civil war',
    first: 1975,
    last: 1976,
    snapshot: 1975,
    headline:
      'Beirut, April 1975. Gunmen killed four Phalangists. Phalangists then attacked a bus carrying Palestinian passengers. Street fighting spread.',
    source: loc(59),
  },
  {
    id: 'invasions',
    short: 'Invasions',
    first: 1977,
    last: 1984,
    snapshot: 1982,
    headline: 'Israel entered southern Lebanon in 1978 and invaded again in 1982. The second invasion reached Beirut.',
    source: secretary(2),
  },
  {
    id: 'taif',
    short: 'Taif',
    first: 1985,
    last: 1990,
    snapshot: 1989,
    headline:
      'The deputies agreed at Taif in October 1989. Constitutional amendments followed in September 1990. Rival governments persisted until 13 October.',
    source: lebanese(5),
  },
  {
    id: 'postwar',
    short: 'Postwar',
    first: 1991,
    last: 2004,
    snapshot: 1992,
    headline: 'Nine women stood for Parliament in 1992. Three won. In 1996 women again held three of the 128 seats.',
    source: un(536346, 'CEDAW/C/LBN/1', 63, 'Lebanon · CEDAW'),
  },
  {
    id: 'doha',
    short: 'Doha',
    first: 2005,
    last: 2008,
    snapshot: 2008,
    headline:
      'The 2008 Doha agreement set out a 30-member unity cabinet. The majority would name 16 ministers, the opposition 11 and the president three.',
    source: un(636377, 'S/2008/578', 3, 'Doha agreement'),
  },
  {
    id: 'coalitions',
    short: 'Coalitions',
    first: 2009,
    last: 2018,
    snapshot: 2018,
    headline:
      'In 2018, Hezbollah and the Free Patriotic Movement shared lists in two districts. Hezbollah ran against FPM allies in four.',
    source: eu(2018, 11),
  },
  {
    id: 'election',
    short: 'Parliament',
    first: 2019,
    last: 2022,
    snapshot: 2022,
    headline: 'In 2022, emerging groups won 13 seats and independents 15. Eight women won seats, up from six in 2018.',
    source: election(2),
  },
  {
    id: 'border',
    short: 'Blue Line',
    first: 2023,
    last: 2026,
    snapshot: 2025,
    headline:
      'Parliament voted on 9 March 2026 to extend its term by two years. The Constitutional Council rejected three challenges on 8 April.',
    source: un(4122686, 'S/2026/566', 11),
  },
]

// Never turn a religious affiliation into an actor. A historical party militia
// and its modern political party deliberately have distinct keys.
export const actors = {
  parliament: 'Lebanese Parliament',
  lebanon: 'Lebanese government',
  presidency: 'Lebanese presidency',
  president: 'Joseph Aoun',
  michel: 'Michel Aoun',
  loyalists: 'Michel Aoun’s forces',
  sleiman: 'Michel Sleiman',
  parliamentChair: 'Nabih Berri',
  cabinet: 'Nawaf Salam’s cabinet',
  mikati: 'Najib Mikati’s cabinet',
  hariri: 'Saad Hariri’s 2019 cabinet',
  previous: 'Saad Hariri’s 2016 cabinet',
  saad: 'Saad Hariri',
  hassan: 'Hassan Diab',
  najib: 'Najib Mikati',
  nawaf: 'Nawaf Salam',
  diab: 'Hassan Diab’s cabinet',
  unity: 'Fouad Siniora’s 2008 cabinet',
  courts: 'Constitutional Council',
  lnm: 'Lebanese National Movement',
  front: 'Lebanese Front',
  laa: 'Lebanese Arab Army',
  phalange: 'Phalangist militia',
  tigers: 'Tigers militia',
  lf: 'Lebanese Forces militia',
  modernLF: 'Lebanese Forces party',
  kataeb: 'Kataeb party',
  fpm: 'Free Patriotic Movement',
  future: 'Future Movement',
  psp: 'Progressive Socialist Party',
  ssnp: 'Syrian Social Nationalist Party',
  ldp: 'Lebanese Democrat Party · PA-X',
  marada: 'Marada Movement',
  march8: 'March 8 alliance',
  march14: 'March 14 alliance',
  amal: 'Amal',
  hezbollah: 'Hezbollah',
  plo: 'Palestine Liberation Organization',
  fatah: 'Fatah',
  un: 'United Nations',
  unifil: 'UNIFIL',
  council: 'UN Security Council',
  league: 'Arab League',
  adf: 'Arab Deterrent Force',
  dialogue: 'Lebanese National Dialogue Conference',
  israel: 'Israel',
  syria: 'Syria',
  usa: 'United States',
  france: 'France',
  iran: 'Iran',
  qatar: 'Qatar',
}
type Actor = keyof typeof actors
type Kind =
  | 'Fighting'
  | 'Deployment'
  | 'Shelling'
  | 'Mediation'
  | 'Military access'
  | 'Alliance'
  | 'Political agreement'
  | 'Electoral alliance'
  | 'Treaty'
  | 'Withdrawal'
  | 'Legislation'
  | 'Representation'
  | 'Disagreement'
  | 'Appointment'
  | 'Election'
  | 'Confidence vote'
  | 'Cabinet'
  | 'Diplomacy'
  | 'Cabinet boycott'
  | 'Ceasefire terms'
  | 'Talks'
  | 'Mandate'
  | 'Opposition'
  | 'Memorandum'
  | 'Agreement parties'
  | 'National dialogue'
  | 'Formation'
  | 'Resignation'
  | 'Designation'
  | 'Nomination support'
  | 'Caretaker government'
  | 'Withdrawal from talks'
  | 'Aid conference'

// A role is attached to one meeting. Only a representative explicitly
// identified in the source can make the record searchable under a party.
export type Participant = ({ person: Actor } | { name: string }) & { role: string; party?: Actor }
export type RecordEntry = {
  event?: number
  year: number
  date: string
  from: Actor
  to: Actor
  kind: Kind
  directed?: boolean
  note: string
  source: Citation
  also?: Citation
  caution?: string
  participants?: Participant[]
  roster?: 'mediators' | 'doha' | 'hariri' | 'diab-pro' | 'diab-opposition' | 'boycott'
  views?: [{ name: string; text: string; source: Citation }, { name: string; text: string; source: Citation }]
}
// Expand only the documented role of each participant, never a set of
// pairwise ties or a seat allocation. The view folds identical roles together.
function roles({
  from,
  ...entry
}: Omit<RecordEntry, 'from'> & { from: Actor[]; roster: NonNullable<RecordEntry['roster']> }): RecordEntry[] {
  return from.map((actor) => ({ ...entry, from: actor, directed: true }))
}
// ESD 18.1 marks 8638 as confirmed. Retain the source code, and make the
// disagreement about the reported deployment visible with that exact row.
export const somaliaAccounts: NonNullable<RecordEntry['views']> = [
  {
    name: 'UN Monitoring Group',
    text: 'It reported that Somalia’s Islamic Courts Union sent fighters to Lebanon in July 2006.',
    source: un(587373, 'S/2006/913', 23),
  },
  {
    name: 'International Crisis Group',
    text: 'Its January 2007 assessment questioned the credibility of that deployment claim.',
    source: source('Africa Briefing 45 · note 24', 'https://fln.dk/media/0k3nq141/soma213.pdf#page=7'),
  },
]
export const entries: RecordEntry[] = [
  {
    year: 1975,
    date: '1975',
    from: 'front',
    to: 'lnm',
    kind: 'Fighting',
    note: 'The Front grouped several militias. Kamal Jumblatt’s movement included leftist groups and Palestinian factions.',
    source: loc(60),
  },
  {
    year: 1976,
    date: 'Mar 1976',
    from: 'laa',
    to: 'lnm',
    kind: 'Alliance',
    note: 'Army mutineers led by Ahmad Khatib formed the Lebanese Arab Army and joined Jumblatt’s movement.',
    source: loc(61),
  },
  {
    year: 1976,
    date: 'May 1976',
    from: 'syria',
    to: 'lnm',
    kind: 'Fighting',
    directed: true,
    note: 'Syrian forces attacked the movement as its offensive advanced in Mount Lebanon.',
    source: loc(61),
  },
  {
    year: 1976,
    date: 'Oct 1976',
    from: 'league',
    to: 'adf',
    kind: 'Mandate',
    directed: true,
    note: 'The Arab League created a multinational force in Lebanon.',
    source: secretary(1),
  },
  {
    year: 1976,
    date: 'Oct 1976',
    from: 'syria',
    to: 'adf',
    kind: 'Deployment',
    directed: true,
    note: 'Syria supplied roughly 27,000 of the initial 30,000 troops.',
    source: secretary(1),
  },
  {
    year: 1978,
    date: '19 Mar 1978',
    from: 'council',
    to: 'unifil',
    kind: 'Mandate',
    directed: true,
    note: 'Resolution 425 tasked the new UN force with verifying Israel’s withdrawal and helping restore Lebanese state authority.',
    source: source('Resolution 425', 'https://digitallibrary.un.org/record/71622/files/S_RES_425%281978%29-EN.pdf'),
  },
  {
    year: 1980,
    date: '1980',
    from: 'amal',
    to: 'fatah',
    kind: 'Fighting',
    note: 'Amal fought the Palestinian organization in southern Lebanon.',
    source: loc(66),
  },
  {
    year: 1980,
    date: 'Jul 1980',
    from: 'phalange',
    to: 'tigers',
    kind: 'Fighting',
    note: 'Bashir Gemayel’s militia defeated the National Liberal Party’s Tigers in a split within the Lebanese Front.',
    source: loc(66),
  },
  {
    year: 1981,
    date: 'Jul 1981',
    from: 'usa',
    to: 'plo',
    kind: 'Mediation',
    directed: true,
    note: 'US envoy Philip Habib negotiated a ceasefire between the PLO and Israel.',
    source: war,
  },
  {
    year: 1982,
    date: 'Jun 1982',
    from: 'israel',
    to: 'syria',
    kind: 'Fighting',
    directed: true,
    note: 'Israeli forces destroyed Syrian missile positions in the Bekaa Valley.',
    source: war,
  },
  {
    year: 1982,
    date: 'Aug 1982',
    from: 'usa',
    to: 'plo',
    kind: 'Mediation',
    directed: true,
    note: 'The PLO agreed to leave Beirut under international supervision. The evacuation began on 21 August.',
    source: war,
  },
  {
    year: 1982,
    date: 'Sep 1982',
    from: 'israel',
    to: 'phalange',
    kind: 'Military access',
    directed: true,
    note: 'Israeli forces allowed militiamen into Sabra and Shatila. The militiamen massacred Palestinian civilians in the camps.',
    source: war,
    also: secretary(2),
  },
  {
    year: 1983,
    date: 'May 1983',
    from: 'lebanon',
    to: 'israel',
    kind: 'Political agreement',
    note: 'Washington helped negotiate a withdrawal agreement. The Lebanese government cancelled it in March 1984.',
    source: secretary(2),
  },
  {
    year: 1988,
    date: 'Sep 1988',
    from: 'presidency',
    to: 'michel',
    kind: 'Appointment',
    directed: true,
    note: 'Outgoing president Amine Gemayel appointed Aoun to lead a military government. The sitting government contested the appointment.',
    source: lebanese(5),
  },
  {
    year: 1989,
    date: '1989',
    from: 'amal',
    to: 'hezbollah',
    kind: 'Fighting',
    note: 'The two militias fought one another in southern Lebanon. UCDP records further fighting between them in 1990.',
    source: source(
      'UN University · PDF 104',
      'https://digitallibrary.un.org/record/602125/files/Humanitariandiplomacy.pdf#page=104',
    ),
  },
  {
    year: 1989,
    date: '22 Oct 1989',
    from: 'league',
    to: 'parliament',
    kind: 'Mediation',
    directed: true,
    note: 'Arab League negotiations brought the deputies together at Taif in Saudi Arabia.',
    source: secretary(2),
  },
  {
    year: 1990,
    date: '28 Apr 1990',
    from: 'lebanon',
    to: 'lf',
    kind: 'Political agreement',
    note: 'UCDP records these parties and this date for Taif in its peace series. Deputies had already agreed on the text in 1989.',
    source: source('UCDP · ID 1640', 'https://ucdp.uu.se/downloads/peace/ucdp-peace-agreements-222.xlsx'),
  },
  {
    year: 1991,
    date: '22 May 1991',
    from: 'lebanon',
    to: 'syria',
    kind: 'Treaty',
    note: 'The two states concluded a treaty of cooperation and coordination in Damascus.',
    source: source('UN treaty 28932', 'https://treaties.un.org/Pages/showDetails.aspx?objid=08000002800b9fe2'),
  },
  {
    year: 1996,
    date: '18 Apr 1996',
    event: 177503,
    from: 'israel',
    to: 'unifil',
    kind: 'Shelling',
    directed: true,
    note: 'Israeli shells struck the UN compound at Qana. More than 100 civilians sheltering there died.',
    source: un(212595, 'S/1996/337', 1),
    views: [
      {
        name: 'Israeli military',
        text: 'General Harel attributed the strike to a combination of errors and chance.',
        source: qana,
      },
      {
        name: 'UN military adviser',
        text: 'General van Kappen considered that explanation unlikely but could not rule it out.',
        source: qana,
      },
    ],
  },
  {
    year: 1996,
    date: 'Apr 1996',
    from: 'france',
    to: 'usa',
    kind: 'Mediation',
    note: 'French and US diplomacy helped secure a partial ceasefire that took effect on 27 April.',
    source: un(218489, 'S/1996/575', 5),
  },
  {
    year: 2000,
    date: '16 Jun 2000',
    from: 'israel',
    to: 'lebanon',
    kind: 'Withdrawal',
    directed: true,
    note: 'The UN verified the withdrawal of Israeli forces under Security Council resolution 425.',
    source: secretary(3),
  },
  {
    year: 2005,
    date: 'Apr–May 2005',
    from: 'syria',
    to: 'lebanon',
    kind: 'Withdrawal',
    directed: true,
    note: 'The UN verified Syrian military withdrawal, leaving one border location unresolved. It could not verify the departure of every intelligence operative.',
    source: un(549991, 'S/2005/331', 5),
    also: un(549991, 'S/2005/331', 6),
  },
  {
    year: 2005,
    date: '2005',
    from: 'future',
    to: 'march14',
    kind: 'Alliance',
    directed: true,
    note: 'The Future Movement led the alliance formed after the assassination of Rafik Hariri. Its partners included the Lebanese Forces and Kataeb.',
    source: eu(2018, 11),
  },
  {
    year: 2005,
    date: '2005',
    from: 'hezbollah',
    to: 'march8',
    kind: 'Alliance',
    directed: true,
    note: 'Hezbollah led the March 8 alliance, which included Amal.',
    source: eu(2018, 11),
  },
  {
    year: 2006,
    date: '6 Feb 2006',
    from: 'fpm',
    to: 'hezbollah',
    kind: 'Memorandum',
    note: 'The parties called for a national defence strategy and set out when Hezbollah could justify keeping its arms.',
    participants: [
      { person: 'michel', role: 'Free Patriotic Movement' },
      { name: 'Hassan Nasrallah', role: 'Hezbollah' },
    ],
    source: pax(1262),
    also: source('Text · § 10', 'https://www.peaceagreements.org/media/documents/ag1262_56d828a8a7df9.pdf#page=5'),
  },
  {
    year: 2006,
    date: '11 Aug 2006',
    from: 'israel',
    to: 'hezbollah',
    kind: 'Ceasefire terms',
    note: 'Resolution 1701 called for Hezbollah to cease attacks and Israel to cease offensive military operations.',
    source: source(
      'Resolution 1701 · p. 2',
      'https://digitallibrary.un.org/record/581053/files/S_RES_1701%282006%29-EN.pdf#page=2',
    ),
  },
  ...roles({
    roster: 'mediators',
    year: 2008,
    date: '16–21 May 2008',
    from: ['qatar', 'league'],
    to: 'dialogue',
    kind: 'Mediation',
    note: 'Qatar and the Arab League mediated the Doha talks among Lebanese political leaders.',
    source: doha(2),
  }),
  ...roles({
    roster: 'doha',
    year: 2008,
    date: '21 May 2008',
    from: ['hezbollah', 'amal', 'ssnp', 'ldp', 'psp', 'future', 'lebanon'],
    to: 'dialogue',
    kind: 'Agreement parties',
    note: 'PA-X lists seven parties to the accord. They pledged to resolve disputes without violence.',
    source: pax(729),
    also: un(636377, 'S/2008/578', 4, 'Doha agreement'),
  }),
  {
    year: 2008,
    date: '25 May 2008',
    from: 'parliament',
    to: 'sleiman',
    kind: 'Election',
    directed: true,
    note: 'Michel Sleiman became president four days after the parties agreed at Doha.',
    source: doha(2),
  },
  {
    year: 2008,
    date: '11 Jul 2008',
    from: 'sleiman',
    to: 'unity',
    kind: 'Formation',
    directed: true,
    note: 'Sleiman’s decree put the Doha formula into practice. The majority took 16 posts, the opposition 11 and the president’s nominees three.',
    source: doha(11),
  },
  {
    year: 2008,
    date: '12 Aug 2008',
    from: 'parliament',
    to: 'unity',
    kind: 'Confidence vote',
    directed: true,
    note: 'Parliament endorsed Siniora’s cabinet and its programme.',
    source: doha(11),
  },
  {
    year: 2008,
    date: '16 Sep 2008',
    from: 'sleiman',
    to: 'dialogue',
    kind: 'National dialogue',
    directed: true,
    note: 'Sleiman chaired talks on defence with 14 leaders the UN identifies as participants in the Doha signing.',
    participants: [
      { person: 'parliamentChair', role: 'Speaker of Parliament' },
      { name: 'Fouad Siniora', role: 'Prime minister' },
      { person: 'saad', role: 'Leader', party: 'future' },
      { name: 'Walid Jumblatt', role: 'Leader', party: 'psp' },
      { person: 'michel', role: 'Leader', party: 'fpm' },
      { name: 'Mohammad Raad', role: 'MP representing the secretary-general', party: 'hezbollah' },
      { name: 'Samir Geagea', role: 'Leader', party: 'modernLF' },
      { name: 'Amine Gemayel', role: 'Former president and leader', party: 'kataeb' },
      { name: 'Elias Skaff', role: 'Minister' },
      { name: 'Mohammad Safadi', role: 'Minister' },
      { name: 'Hagop Pakradounian', role: 'MP' },
      { name: 'Ghassan Tueni', role: 'MP' },
      { name: 'Boutros Harb', role: 'MP' },
      { name: 'Michel Murr', role: 'MP' },
    ],
    source: doha(7),
    also: doha(8),
  },
  {
    year: 2008,
    date: '15 Oct 2008',
    from: 'lebanon',
    to: 'syria',
    kind: 'Diplomacy',
    note: 'The foreign ministers signed a memorandum establishing diplomatic relations.',
    source: doha(2),
  },
  {
    year: 2016,
    date: '31 Oct 2016',
    from: 'parliament',
    to: 'michel',
    kind: 'Election',
    directed: true,
    note: 'Parliament elected Michel Aoun president after a vacancy of more than two years.',
    source: source(
      'UN · A/72/371/Add.1 · p. 22',
      'https://digitallibrary.un.org/record/1305047/files/A_72_371_Add-1-EN.pdf#page=22',
    ),
  },
  {
    year: 2016,
    date: '18 Dec 2016',
    from: 'saad',
    to: 'previous',
    kind: 'Formation',
    directed: true,
    note: 'Saad Hariri formed a government after the presidential vacancy ended.',
    source: un(861993, 'S/2017/201', 1),
  },
  {
    year: 2016,
    date: '28 Dec 2016',
    from: 'parliament',
    to: 'previous',
    kind: 'Confidence vote',
    directed: true,
    note: '87 in favour, four against and one abstention.',
    source: chamber(24599),
    also: un(861993, 'S/2017/201', 1),
  },
  {
    year: 2017,
    date: '11–14 Feb 2017',
    from: 'michel',
    to: 'saad',
    kind: 'Disagreement',
    note: 'The president and prime minister publicly disagreed over Hezbollah’s arms.',
    source: un(861993, 'S/2017/201', 6),
    views: [
      {
        name: 'President Michel Aoun',
        text: 'He described Hezbollah’s military role as a necessary complement to the army.',
        source: un(861993, 'S/2017/201', 6),
      },
      {
        name: 'Prime Minister Saad Hariri',
        text: 'He argued that defence rested on the army and the state alone.',
        source: un(861993, 'S/2017/201', 7),
      },
    ],
  },
  {
    year: 2018,
    date: '6 May 2018',
    from: 'fpm',
    to: 'future',
    kind: 'Electoral alliance',
    note: 'The parties crossed national alliance lines in several districts, including South 3 and Bekaa 1.',
    source: eu(2018, 11),
  },
  {
    year: 2018,
    date: '6 May 2018',
    from: 'fpm',
    to: 'hezbollah',
    kind: 'Electoral alliance',
    note: 'They shared lists in two districts. Hezbollah ran against FPM allies in four.',
    source: eu(2018, 11),
  },
  {
    year: 2018,
    date: '6 May 2018',
    from: 'amal',
    to: 'hezbollah',
    kind: 'Electoral alliance',
    note: 'The two organizations formed the Hope and Loyalty list in Baalbek-Hermel, the Bekaa 3 district.',
    source: source(
      'LCPS · PDF 12',
      'https://api.lcps-lebanon.org/content/uploads/files/1610966670-lcps_election_reports_bekaa_3.pdf#page=12',
    ),
  },
  {
    year: 2019,
    date: '31 Jan 2019',
    from: 'saad',
    to: 'hariri',
    kind: 'Formation',
    directed: true,
    note: 'Hariri announced a 30-member cabinet nearly nine months after the election. Four ministers were women.',
    source: hariri(9),
  },
  ...roles({
    roster: 'hariri',
    year: 2019,
    date: '31 Jan 2019',
    from: ['future', 'modernLF', 'psp', 'hezbollah', 'amal', 'fpm'],
    to: 'hariri',
    kind: 'Cabinet',
    note: 'EU election observers identify six parties in the unity government.',
    source: eu(2022, 10),
    also: hariri(9),
  }),
  {
    year: 2019,
    date: '15 Feb 2019',
    from: 'parliament',
    to: 'hariri',
    kind: 'Confidence vote',
    directed: true,
    caution: 'Counts differ',
    note: 'Parliament records 110 votes for Hariri’s cabinet. The UN reports 111.',
    source: chamber(29128),
    also: hariri(10),
  },
  {
    year: 2019,
    date: '29 Oct 2019',
    from: 'saad',
    to: 'hariri',
    kind: 'Resignation',
    directed: true,
    note: 'Hariri resigned amid nationwide protests.',
    source: diab,
  },
  {
    year: 2019,
    date: '19 Dec 2019',
    from: 'michel',
    to: 'hassan',
    kind: 'Designation',
    directed: true,
    note: 'Aoun asked Diab to form a government after 69 of 128 MPs backed him in consultations.',
    source: diab,
  },
  ...roles({
    roster: 'diab-pro',
    year: 2019,
    date: '19 Dec 2019',
    from: ['amal', 'fpm', 'hezbollah', 'marada'],
    to: 'hassan',
    kind: 'Nomination support',
    note: 'The UN names these parties among those backing Diab for prime minister.',
    source: diab,
  }),
  ...roles({
    roster: 'diab-opposition',
    year: 2019,
    date: 'Dec 2019',
    from: ['future', 'kataeb', 'modernLF', 'psp'],
    to: 'hassan',
    kind: 'Opposition',
    note: 'The UN records four parties announcing they would join the opposition.',
    source: diab,
  }),
  {
    year: 2020,
    date: '21 Jan 2020',
    from: 'hassan',
    to: 'diab',
    kind: 'Formation',
    directed: true,
    note: 'President Michel Aoun signed the decree creating Diab’s cabinet. Six of its 20 ministers were women.',
    source: diab,
  },
  {
    year: 2020,
    date: '11 Feb 2020',
    from: 'parliament',
    to: 'diab',
    kind: 'Confidence vote',
    directed: true,
    note: 'Of 84 MPs present, 63 voted for, 20 against and one abstained.',
    source: chamber(29979),
    also: diab,
  },
  {
    year: 2020,
    date: '9 Aug 2020',
    from: 'france',
    to: 'un',
    kind: 'Aid conference',
    note: 'France and the UN convened an emergency conference five days after the Beirut port explosion.',
    source: source(
      'Joint statement',
      'https://www.elysee.fr/emmanuel-macron/2020/08/09/international-conference-on-assistance-and-support-to-beirut-and-the-lebanese-people.en',
    ),
    also: un(3888375, 'S/2020/1032', 2),
  },
  {
    year: 2020,
    date: '10 Aug 2020',
    from: 'hassan',
    to: 'diab',
    kind: 'Resignation',
    directed: true,
    note: 'Diab announced the resignation of his cabinet after the Beirut port explosion.',
    source: un(3888375, 'S/2020/1032', 2),
  },
  {
    year: 2020,
    date: '22 Oct 2020',
    from: 'michel',
    to: 'saad',
    kind: 'Designation',
    directed: true,
    note: 'Hariri was asked to form another cabinet. He and President Aoun had reached no agreement by year-end.',
    source: talks,
  },
  {
    year: 2020,
    date: '2 Dec 2020',
    from: 'france',
    to: 'un',
    kind: 'Aid conference',
    note: 'At a second conference, participants urged Lebanese leaders to form a government and carry out reforms.',
    source: source(
      'Co-chairs · French',
      'https://www.elysee.fr/emmanuel-macron/2020/12/02/communique-conclusions-des-co-presidences-france-et-nations-unies-a-loccasion-de-la-conference-de-soutien-a-la-population-libanaise',
    ),
    also: talks,
  },
  {
    year: 2021,
    date: '15 Jul 2021',
    from: 'saad',
    to: 'michel',
    kind: 'Withdrawal from talks',
    note: 'Hariri gave up his attempt to form another government after nearly nine months.',
    source: mikati,
    also: talks,
  },
  {
    year: 2021,
    date: '26 Jul 2021',
    from: 'michel',
    to: 'najib',
    kind: 'Designation',
    directed: true,
    note: 'Mikati had the backing of 72 of 118 MPs. Ten seats were vacant.',
    source: mikati,
  },
  {
    year: 2021,
    date: '10 Sep 2021',
    from: 'najib',
    to: 'mikati',
    kind: 'Formation',
    directed: true,
    note: 'Mikati and President Michel Aoun signed the decree. One of the 24 ministers was a woman.',
    source: mikati,
  },
  {
    year: 2021,
    date: '20 Sep 2021',
    from: 'parliament',
    to: 'mikati',
    kind: 'Confidence vote',
    directed: true,
    caution: 'Counts differ',
    note: 'Parliament records 80 votes in favour. The UN reports 85. Both record 15 against.',
    source: chamber(30993),
    also: mikati,
  },
  ...roles({
    roster: 'boycott',
    year: 2021,
    date: '12 Oct–Dec 2021',
    from: ['amal', 'hezbollah'],
    to: 'mikati',
    kind: 'Cabinet boycott',
    note: 'Amal and Hezbollah ministers refused to attend over the port investigation. The cabinet did not meet again that year.',
    source: source(
      'UN Lebanon · p. 6',
      'https://lebanon.un.org/sites/default/files/2022-04/2021%20UN%20Country%20Annual%20Results%20Report_Lebanon_online%20version-FINAL.pdf#page=6',
    ),
  }),
  {
    year: 2022,
    date: 'May 2022',
    from: 'modernLF',
    to: 'hezbollah',
    kind: 'Disagreement',
    note: 'During the campaign, Lebanese Forces candidates called for Hezbollah to disarm. Hezbollah defended armed resistance to Israel.',
    source: eu(2022, 11),
  },
  {
    year: 2022,
    date: 'May 2022',
    from: 'kataeb',
    to: 'hezbollah',
    kind: 'Disagreement',
    note: 'Kataeb candidates also called for Hezbollah to disarm.',
    source: eu(2022, 11),
  },
  {
    year: 2022,
    date: '15 May 2022',
    from: 'amal',
    to: 'hezbollah',
    kind: 'Representation',
    note: 'The UN reported that the two parties retained all seats reserved for Shia representatives.',
    source: election(1),
  },
  {
    year: 2022,
    date: '22 May 2022',
    from: 'najib',
    to: 'mikati',
    kind: 'Caretaker government',
    directed: true,
    note: 'Mikati’s cabinet became a caretaker government when the new parliamentary term began.',
    source: election(2),
  },
  {
    year: 2022,
    date: '31 May 2022',
    from: 'parliament',
    to: 'parliamentChair',
    kind: 'Election',
    directed: true,
    note: 'Nabih Berri of Amal secured a seventh consecutive term as speaker with 65 votes in the 128-seat chamber.',
    source: election(2),
  },
  {
    year: 2022,
    date: '23 Jun 2022',
    from: 'michel',
    to: 'najib',
    kind: 'Designation',
    directed: true,
    note: 'Mikati received a new mandate with 54 MPs’ support. Talks on a cabinet were still under way in September.',
    source: election(2),
  },
  {
    year: 2023,
    date: '8 Oct 2023',
    from: 'israel',
    to: 'hezbollah',
    kind: 'Fighting',
    note: 'Cross-border exchanges of fire began around the disputed Shebaa Farms area and spread along the Blue Line.',
    source: un(4028580, 'S/2023/879', 1),
  },
  {
    year: 2024,
    date: '26 Nov 2024',
    from: 'france',
    to: 'usa',
    kind: 'Mediation',
    note: 'France and the United States announced the terms after talks with Lebanon and Israel.',
    source: un(4068549, 'S/2024/870', 1),
  },
  {
    year: 2024,
    date: '27 Nov 2024',
    from: 'israel',
    to: 'lebanon',
    kind: 'Ceasefire terms',
    note: 'Israel undertook to stop offensive operations in Lebanon. Lebanon undertook to prevent armed groups operating against Israel.',
    source: un(4068549, 'S/2024/870', 2),
  },
  {
    year: 2025,
    date: '9 Jan 2025',
    from: 'parliament',
    to: 'president',
    kind: 'Election',
    directed: true,
    note: 'Joseph Aoun won 99 of 128 votes in the second round, ending a 26-month vacancy.',
    source: president(3),
  },
  {
    year: 2025,
    date: '13 Jan 2025',
    from: 'president',
    to: 'nawaf',
    kind: 'Designation',
    directed: true,
    note: 'Joseph Aoun asked Salam to form a government after 84 of 128 MPs backed him.',
    source: president(3),
  },
  {
    year: 2025,
    date: '8 Feb 2025',
    from: 'president',
    to: 'cabinet',
    kind: 'Formation',
    directed: true,
    note: 'Aoun signed the decree forming Salam’s cabinet. Five of its 24 ministers were women.',
    participants: [{ person: 'nawaf', role: 'Prime minister' }],
    source: president(4),
  },
  {
    year: 2025,
    date: '26 Feb 2025',
    from: 'parliament',
    to: 'cabinet',
    kind: 'Confidence vote',
    directed: true,
    note: '95 voted for Salam’s government, 12 against and four abstained.',
    source: chamber(34041),
    also: president(4),
  },
  {
    year: 2026,
    date: '8 Apr 2026',
    from: 'courts',
    to: 'parliament',
    kind: 'Legislation',
    directed: true,
    note: 'The Council upheld the extension of Parliament’s term but called for it to end when circumstances permitted.',
    source: un(4122686, 'S/2026/566', 11),
  },
  {
    year: 2026,
    date: '21–22 Jun 2026',
    from: 'israel',
    to: 'hezbollah',
    kind: 'Disagreement',
    note: 'The two sides gave different interpretations of the ceasefire announced on 19 June.',
    source: report(3),
    views: [
      {
        name: 'Hezbollah · 21 June',
        text: 'Naim Qassem said the ceasefire gave Israel no freedom to act and violations would face a response.',
        source: report(3),
      },
      {
        name: 'Israeli government · 22 June',
        text: 'Benjamin Netanyahu said Israeli forces retained freedom to act in southern Lebanon.',
        source: report(3),
      },
    ],
  },
  {
    year: 2026,
    date: '26 Jun 2026',
    from: 'israel',
    to: 'lebanon',
    kind: 'Talks',
    note: 'The two governments and the US agreed on a framework linking Lebanese state control, disarmament and Israeli redeployment. The UN reported disputes over implementation.',
    source: report(1),
  },
  {
    year: 2026,
    date: '28 Jun 2026',
    from: 'nawaf',
    to: 'parliamentChair',
    kind: 'Talks',
    note: 'Salam and Berri called for unity despite disagreement over the framework for negotiations.',
    source: report(9),
  },
  {
    year: 2026,
    date: '16 Sep 2026',
    from: 'parliament',
    to: 'cabinet',
    kind: 'Confidence vote',
    directed: true,
    note: 'Parliament renewed confidence in Salam’s government with 68 votes for, 12 against and two abstentions.',
    source: chamber(36998),
    also: report(10),
  },
]
