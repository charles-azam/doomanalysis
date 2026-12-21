// Published summary cells. Columns in a row can have different bases, as
// labelled alongside each chart. Never multiply rounded results by populations.
export type Fraction = [label: string, ...values: (number | null)[]]
export const insee = 'https://www.insee.fr/fr/statistiques/6793308'
export const fso = 'https://dam-api.bfs.admin.ch/hub/api/dam/assets/34788129/master#page='
export const lebanonEstimate = 'https://www.pewresearch.org/future-of-world-religions/country/lebanon/'
export const lebanonSources =
  'https://www.pewresearch.org/wp-content/uploads/sites/20/2026/11/pr_2026.11.18_religious-projections_a-a.pdf#page=26'
export const lebanonCitizens =
  'https://2021-2025.state.gov/reports/2023-report-on-international-religious-freedom/lebanon/'

// INED–INSEE, Trajectoires et Origines 2. Figure 2 total and Figures 5a, 5b
// within each respondent affiliation. 0% Jewish is a whole-percent publication.
export const affiliation: Fraction[] = [
  ['No religion', 51, null, null],
  ['Catholic', 29, 8, 15],
  ['Other Christian', 9, 22, 31],
  ['Muslim', 10, 20, 58],
  ['Jewish', 0, 34, 41],
  ['Buddhist', 1, 23, 32],
  ['Other', 1, 7, 49],
]

// Figure 6. Rows are parents' affiliation. Columns are the adult answers in
// the same order as the first column of Figure 2, above.
export const parents: Fraction[] = [
  ['No religion', 94, 3, 2, 1, 0, 0, 0],
  ['Catholic', 31, 67, 1, 0, 0, 0, 0],
  ['Other Christian', 28, 1, 69, 1, 0, 0, 0],
  ['Muslim', 8, 0, 0, 91, 0, 0, 0],
  ['Jewish', 16, 0, 0, 0, 84, 0, 0],
  ['Buddhist', 31, 1, 2, 1, 0, 65, 0],
  ['Other', 55, 15, 4, 2, 5, 2, 17],
  ['Mixed', 57, 28, 12, 3, 0, 0, 0],
]

// Swiss Federal Statistical Office, ELRC 2024. PDF p. 9, gr-f-01.08.01elrc01.
export const languagesByAge: Fraction[] = [
  ['All 15+', 36.8, 37.3, 25.9],
  ['15–24', 19.1, 41.0, 39.9],
  ['25–44', 25.4, 43.4, 31.2],
  ['45–64', 36.6, 38.4, 25.0],
  ['65+', 62.1, 25.3, 12.5],
]

// PDF p. 10. All respondents and German-, French- and Italian-speaking regions.
export const regularUse: Fraction[] = [
  ['German', 71.9, 93.7, 15.8, 22.2],
  ['Swiss German', 63.1, 85.3, 6.5, 10.5],
  ['French', 35, 15, 97.4, 18.6],
  ['Italian', 14.2, 10.6, 10.3, 98.3],
  ['English', 43.5, 45.1, 40.9, 33.6],
  ['Spanish', 5.6, 4.4, 9.3, 6.3],
  ['Portuguese', 4.2, 2.6, 8.8, 3.9],
  ['Albanian', 3.5, 4.0, 2.5, 1.3],
  ['BCMS', 3.1, 3.6, 1.7, 3.0],
]
// PDF p. 15. Shares agreeing fully or somewhat with each statement.
export const cohesion: Fraction[] = [
  ['National cohesion', 85.9, 84.3, 89.1, 93.7],
  ['First foreign language', 77.3, 74.7, 82.9, 87.5],
]

// Two separate, attributed excerpts from published country reports.
export const residents: Fraction[] = [
  ['Muslim', 67.8],
  ['Christian', 27.9],
  ['Other religions', 4.3],
]
export const citizens: Fraction[] = [
  ['Muslim, including Druze', 69.3],
  ['Christian', 30.5],
]
