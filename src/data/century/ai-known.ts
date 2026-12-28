/** What is measured on AI and work as this page is written, each with its date. A figure older than three months is replaced before publishing. */
export type Known = { what: string; figure: string; date: string; source: string; url: string }
export const known: Known[] = [
  { what: 'Length of the tasks that the best AI finishes half of the time', figure: '40 hours, between 13 and 2,645. It doubles every 3.6 months', date: '20 November 2026', source: 'METR, GPT-6 Astra', url: 'https://metr.org/blog/2026-11-20-q4-2026-capability-update/' },
  { what: 'Skydive, an AI that uses a computer: time for one task of a public test', figure: '2 minutes, against 11 for the one before it and 1.6 hours for a person', date: '14 December 2026', source: 'OpenAI, on its own product', url: 'https://openai.com/index/meet-skydive/' },
  { what: 'Announced job cuts in the United States that name AI as the cause', figure: '142,393 from January to November, 21% of all cuts', date: '3 December 2026', source: 'Challenger, Gray & Christmas', url: 'https://www.challengergray.com/blog/challenger-report-november-2026-job-cut-plans-rise-71/' },
  { what: 'Jobs of people aged 22 to 25 in the work most exposed to AI, against other work', figure: '19% fewer', date: 'June 2026', source: 'Stanford Digital Economy Lab', url: 'https://digitaleconomy.stanford.edu/news/canariesaug26/' },
  { what: 'Unemployment in the United States', figure: '4.0%, and 4.5% a year before: no rise yet', date: 'November 2026', source: 'Bureau of Labor Statistics', url: 'https://www.bls.gov/news.release/empsit.nr0.htm' },
  { what: 'Unemployment of graduates over 25 in the United States', figure: '2.4%, and 2.9% a year before: no rise yet', date: 'November 2026', source: 'Bureau of Labor Statistics', url: 'https://www.bls.gov/news.release/empsit.t04.htm' },
]
