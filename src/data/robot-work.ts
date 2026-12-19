// Research only. The National Employment Matrix counts US jobs in thousands.
// The Handbook describes duties. Hours are our scenario inputs, independent of Jev.
const handbook = 'https://www.bls.gov/ooh/'
const handling = handbook + 'transportation-and-material-moving/hand-laborers-and-material-movers.htm'
const trades = handbook + 'construction-and-extraction/'
const shiftHours = 8
const hoursPerJob = shiftHours * 250

export const occupations = [
  {
    soc: '53-7064', name: 'Hand packers', jobs: 555_500, hours: 6,
    task: 'Box and label standard goods', limit: 'Fragile items and damaged packaging',
    source: handling,
  },
  {
    soc: '53-7065', name: 'Stockers and order fillers', jobs: 2_804_300, hours: 4,
    task: 'Pick orders and refill shelves', limit: 'Mixed bins, misplaced stock and crowded aisles',
    source: handling,
  },
  {
    soc: '51-2028', name: 'Electrical and electronics assemblers', jobs: 246_300, hours: 4,
    task: 'Position parts in fixtures', limit: 'Flexible wires and rework on faulty parts',
    source: handbook + 'production/assemblers-and-fabricators.htm',
  },
  {
    soc: '37-2011', name: 'Janitors and building cleaners', jobs: 2_432_600, hours: 4,
    task: 'Clean open floors and empty bins', limit: 'Unexpected spills and minor repairs',
    source: handbook + 'building-and-grounds-cleaning/janitors-and-building-cleaners.htm',
  },
  {
    soc: '47-2061', name: 'Construction labourers', jobs: 1_489_300, hours: 2,
    task: 'Move materials and clear debris', limit: 'Uneven ground and changing access routes',
    source: trades + 'construction-laborers-and-helpers.htm',
  },
  {
    soc: '47-2111', name: 'Electricians', jobs: 821_000, hours: 1,
    task: 'Pull cable on prepared routes', limit: 'Hidden faults and code compliance',
    source: trades + 'electricians.htm',
  },
].map((row) => ({ ...row, share: row.hours / shiftHours }))

const jobs = occupations.reduce((sum, role) => sum + role.jobs, 0)
const equivalents = occupations.reduce((sum, role) => sum + role.jobs * role.share, 0)
export const workSample = {
  year: 2025, scenarioYear: 2050,
  source: 'https://www.bls.gov/emp/tables/occupational-projections-and-characteristics.htm',
  jobs, shiftHours, hoursPerJob, annualHours: jobs * hoursPerJob,
  exposedHours: equivalents * hoursPerJob, equivalents, share: equivalents / jobs,
}

export const workView = 'Hand packing has the highest share of repeatable work in this scenario. Stocking and order filling account for the most hours because the occupation is much larger.'

export const workMethod = [
  'US Bureau of Labor Statistics, National Employment Matrix, table 1.2. Six separate occupations in 2025. Handbook links describe duties. This sample covers only selected manual work.',
  '2050 high automation scenario applied to the 2025 job mix. No present-day share is inferred. The hours and obstacles are our judgments. Assume enough robots, including specialised machines, working at human speed and quality at every suitable site.',
  'Assume six hours of repeatable work on a packing line, four for recurring tasks in more varied settings, two on changing construction sites and one for prepared cable runs.',
  'Standardise every job to 250 eight-hour shifts, including part-time jobs. Multiply jobs by assumed hours per shift and by 250. Divide by 2,000 for equivalent work years.',
  'This is a gross ceiling under those assumptions. Costs, supervision and downtime reduce the hours saved. Demand, staffing and reassignment determine any job losses.',
]
