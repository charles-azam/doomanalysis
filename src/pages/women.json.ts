import { women, measureInfo, middle } from '../atlas/women.ts'
import { rights } from '../atlas/rights.ts'
import { religion } from '../atlas/religion.ts'
import { release, trade } from '../atlas/data.ts'
import { sources, license } from '../atlas/struggles.ts'
import { sources as politics, license as politicalLicense } from '../atlas/conflict.ts'
import { aiWork } from '../atlas/ai-work.ts'
const { countries: legal, ...law } = rights
const { countries: groups, ...affiliations } = religion
export const GET = () =>
  Response.json({
    countries: women,
    indicators: measureInfo,
    release,
    law: { ...law, sourceRows: Object.keys(legal).length, coverage: women.filter((p) => p.laws).length },
    affiliations: { ...affiliations, coverage: Object.keys(groups).length },
    middle,
    trade: { year: trade.year, source: trade.source, url: trade.url, code: '8542' },
    violence: {
      year: 2025,
      sources,
      license,
      coverage:
        'UCDP 26.1, by event location. State conflict excludes interstate fighting. Communal fighting is a subset of non-state fighting. The named pair has the largest best estimate.',
    },
    politics: {
      year: 2025,
      source: politics.politics,
      license: politicalLicense,
      interval: 0.68,
      fields: { religion: 'Freedom of religion', polarization: 'Political polarization' },
    },
    aiWork,
  })
