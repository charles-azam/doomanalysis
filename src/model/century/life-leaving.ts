/**
 * What can happen to a person who leaves a religion in a country whose law can punish it, or take something away for it, as of December 2026. It is told of somebody whom the reader knows, and never of the reader.
 * The law and the source are those of `src/data/century/leaving.json`, of which a page of one life needs a line and not the whole.
 */
export const leaving: Readonly<Record<string, { text: string; source: string }>> = {
  AFG: { text: 'A woman you knew had left Islam, and told only you. A court could have jailed her for life.', source: 'https://rukhshana.com/en/how-the-talibans-new-criminal-code-penalises-women/' },
  IRN: { text: 'Somebody you knew had left Islam, and told only you. No written law named it, and a judge who finds none is to look for the answer in religious rulings.', source: 'https://fot.humanists.international/countries/asia-southern-asia/iran/' },
  MDV: { text: 'Somebody you knew had left Islam, and told only you. The constitution said that a non-Muslim could not be a citizen.', source: 'https://fot.humanists.international/countries/asia-southern-asia/maldives/' },
  MRT: { text: 'Somebody you knew had left Islam, and told only you. The sentence was death, and whoever repented was no longer spared it. The country had executed nobody since 1987.', source: 'https://www.hrw.org/news/2018/05/04/mauritania-mandatory-death-penalty-blasphemy' },
  QAT: { text: 'Somebody you knew had left Islam, and told only you. The law allowed a sentence of death for it.', source: 'https://fot.humanists.international/countries/asia-western-asia/qatar/' },
  SAU: { text: 'Somebody you knew had left Islam, and told only you. No written code said what that was, and a judge could sentence him to death for it.', source: 'https://fot.humanists.international/countries/asia-western-asia/saudi-arabia/' },
  YEM: { text: 'Somebody you knew had left Islam, and told only you. A court would have given him three chances and 30 days to come back.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/yemen/' },
  BRN: { text: 'Somebody you knew had left Islam, and told only you. A sentence of death needed his confession, or two witnesses.', source: 'https://www.icj.org/wp-content/uploads/2013/10/Brunei-Syariah-Penal-Code-Order-2013-eng.pdf' },
  MYS: { text: 'Somebody you knew asked a sharia court that year for permission to leave Islam. It was seldom given.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/malaysia/' },
  ERI: { text: 'Somebody you knew had joined a church that was not one of the four recognised. People were jailed for that.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/eritrea/' },
  PRK: { text: 'Somebody you knew prayed, and told only you. Taking up a religion could bring prison or death.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/north-korea/' },
  DZA: { text: 'Somebody you knew had left Islam. When his father died that year he inherited nothing, because there was no will.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/algeria/' },
  EGY: { text: 'Somebody you knew, born a Muslim, had taken another religion. Her identity card went on saying Muslim.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/egypt/' },
  JOR: { text: 'Somebody you knew had left Islam, and told only you. A court could have annulled her marriage.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/jordan/' },
  KWT: { text: 'Somebody you knew had left Islam. When his parents died he had no share in what they left.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/kuwait/' },
  OMN: { text: 'Somebody you knew had left Islam, and was getting a divorce that year. The judge could weigh her religion in deciding who kept the children.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/oman/' },
  PSE: { text: 'Somebody you knew had left Islam, and told only you. A religious court could be asked to end her marriage.', source: 'https://www.dailynewsegypt.com/?p=127017' },
  IRQ: { text: 'Somebody you knew had left Islam. The law went on counting him as a Muslim, whatever he now believed.', source: 'https://www.euaa.europa.eu/country-origin-information-report/231-constitutional-and-legal-framework-religion-and-minorities/' },
  SYR: { text: 'Somebody you knew had left Islam. Her papers went on saying Muslim.', source: 'https://www.euaa.europa.eu/syria-country-focus/263-converts/' },
  MMR: { text: 'Somebody you knew applied that year to change religion. A board asked her why, and then she had to wait 90 days, in case she changed her mind.', source: 'https://fot.humanists.international/countries/asia-south-eastern-asia/myanmar-burma/' },
  LAO: { text: 'Somebody you knew took up Christianity that year. The village officials told her to renounce it or go.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/laos/' },
  PAK: { text: 'Somebody you knew had left Islam, and told only you. No law forbade it. Saying so could bring a charge of blasphemy, for which the penalty could be death.', source: 'https://www.state.gov/reports/2023-report-on-international-religious-freedom/pakistan/' },
  BGD: { text: 'Somebody you knew had left Islam, and wrote about it under another name. Writing about it under their own had cost people their lives.', source: 'https://fot.humanists.international/countries/asia-southern-asia/bangladesh/' },
  UZB: { text: 'Somebody you knew had changed religion. No law forbade it. Her family kept her at home.', source: 'https://fot.humanists.international/countries/asia-central-asia/uzbekistan/' },
}
/** The news after which the law of December 2026 may no longer be the law. */
export const rewrites: ReadonlySet<string> = new Set(['coup', 'takeover', 'uprising', 'power-changes', 'democracy-rises', 'democracy-falls', 'war-start', 'interstate-end'])
