import { companies, sources } from '../atlas/companies.ts'

export const GET = () => Response.json({
  reviewed: '2026-12-12',
  scope: 'Selected roles. Sites can appear more than once. Capacity and equipment counts do not measure throughput. No customs route is assigned to any company.',
  credit: 'ESMC, CSCS, LONGi, Saudi Aramco, Olam Agri, US EIA, US DOE, Oak Ridge National Laboratory, Press Information Bureau of India. Contains UK public sector information licensed under the Open Government Licence v3.0.',
  ukLicence: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
  records: companies.map(({ id, company, corporation, facility, iso, chain, stage, role, scope, kind, value, unit, date, sourceLink, gas }) => ({
    id, company, corporation, facility, iso, chain, stage, role, scope, kind, value, unit, date,
    source: sourceLink[0], url: sourceLink[1],
    gasSupplier: gas ? { name: 'GAIL', date: '22 Mar 2022 report', source: sources.gas[0], url: sources.gas[1] } : undefined,
  })),
})
