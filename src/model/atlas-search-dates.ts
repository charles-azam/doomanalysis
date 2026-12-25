import type { Section } from '../data/atlas/directory.ts'
import { historyStart, lastYear } from '../data/atlas/metrics.ts'
import { acceptsYear, datedPanel } from './atlas-period.ts'
import { inventory } from './earth/forests.ts'
import { isEurope, silc } from './relations/europe.ts'
import { isMemberMeasure, memberYears } from './relations/representation.ts'

// These are the years in the World year picker, including years with gaps in
// individual countries. Check every interval against the whole release in tests.
// Loading all the original observations here would add megabytes to search.
const through: Record<string, number> = {}
for (const [end, codes] of [
  [2021, 'EG.ELC.RNEW.ZS'],
  [2022, 'ER.H2O.FWST.ZS ER.H2O.INTR.PC'],
  [2023, 'VC.IHR.PSRC.P5 EN.ATM.PM25.MC.M3 SH.STA.MMRT IS.AIR.PSGR'],
  [
    2024,
    'EN.POP.DNST SP.DYN.TFRT.IN AG.LND.TOTL.K2 AG.LND.FRST.ZS AG.LND.ARBL.HA AG.LND.ARBL.ZS AG.LND.ARBL.HA.PC AG.PRD.CREL.MT AG.YLD.CREL.KG AG.CON.FERT.ZS SP.DYN.LE00.IN SH.DYN.MORT SH.H2O.SMDW.ZS SH.STA.SMSS.ZS EG.ELC.ACCS.ZS SH.XPD.CHEX.PC.CD SN.ITK.DEFC.ZS SP.DYN.LE00.FE.IN SP.ADO.TFRT EG.USE.COMM.FO.ZS EG.IMP.CONS.ZS IS.SHP.GOOD.TU',
  ],
] as const)
  for (const id of codes.split(' ')) through[id] = end
const since: Record<string, number> = {}
for (const [start, codes] of [
  [
    1961,
    'NY.GDP.MKTP.KD.ZG SP.POP.GROW EN.POP.DNST AG.LND.TOTL.K2 AG.LND.ARBL.HA AG.LND.ARBL.ZS AG.LND.ARBL.HA.PC AG.PRD.CREL.MT AG.YLD.CREL.KG AG.CON.FERT.ZS ER.H2O.INTR.PC',
  ],
  [
    1962,
    'ER.H2O.FWST.ZS TX.VAL.FOOD.ZS.UN TX.VAL.FUEL.ZS.UN TX.VAL.MMTL.ZS.UN TX.VAL.MANF.ZS.UN TX.VAL.AGRI.ZS.UN TM.VAL.FOOD.ZS.UN TM.VAL.FUEL.ZS.UN TM.VAL.MMTL.ZS.UN TM.VAL.MANF.ZS.UN TM.VAL.AGRI.ZS.UN',
  ],
  [1970, 'BX.KLT.DINV.WD.GD.ZS BX.TRF.PWKR.DT.GD.ZS IS.AIR.PSGR'],
  [1985, 'SH.STA.MMRT SP.M18.2024.FE.ZS'],
  [
    1990,
    'NY.GDP.PCAP.PP.CD AG.LND.FRST.K2 AG.LND.FRST.ZS VC.IHR.PSRC.P5 EG.ELC.ACCS.ZS IT.NET.USER.ZS EN.ATM.PM25.MC.M3 SL.TLF.CACT.FE.ZS EG.USE.ELEC.KH.PC EG.ELC.RNEW.ZS EG.USE.COMM.FO.ZS EG.IMP.CONS.ZS',
  ],
  [1991, 'SL.UEM.TOTL.ZS SL.AGR.EMPL.ZS SL.IND.EMPL.ZS'],
  [1996, 'GB.XPD.RSDV.GD.ZS'],
  [1997, 'SG.GEN.PARL.ZS'],
  [2000, 'SH.H2O.SMDW.ZS SH.STA.SMSS.ZS SH.XPD.CHEX.PC.CD'],
  [2001, 'SN.ITK.DEFC.ZS'],
  [2005, 'IS.SHP.GOOD.TU'],
  [2007, 'TX.VAL.TECH.CD'],
  [2011, 'WHR'],
  [2025, 'GD_WBL_OVL_LAW'],
] as const)
  for (const id of codes.split(' ')) since[id] = start

// The year parameter belongs to a specific panel. In particular, changing
// the national water account cannot re-date the Egyptian irrigation survey.
export function topicDate({ key, link, year }: { key: Section; link: URL; year: number }): string | undefined {
  const q = link.searchParams
  const hash = link.hash
  const metric = q.get('measure') ?? ''
  const span = (start: number, end: number, field = 'year') => (year >= start && year <= end ? field : undefined)
  if (!Number.isInteger(year) || year < 1750 || year > 2026) return
  switch (key) {
    case 'world': {
      const code = q.get('metric') ?? ''
      // The World Happiness Report has no figure for 2013.
      if (code === 'WHR' && year === 2013) return
      return span(since[code] ?? historyStart, through[code] ?? lastYear)
    }
    case 'climate':
      if (q.get('layer') === 'humidity') return span(1973, 2024, 'airYear')
      if (q.has('period') || !['pre', 'tmp'].includes(q.get('layer') ?? '')) return
      return span(1901, 2025)
    case 'exposure': {
      const k = q.get('risk')
      if (!k) return
      if (k.startsWith('tm')) return span(1979, 2025)
      return k.startsWith('spei') ? span(1902, 2024) : span(2001, 2020)
    }
    case 'emissions':
      if (hash === '#budget' || hash === '#atmosphere') return datedPanel({ key, hash, year })
      if (!metric) return
      if (metric === 'consumption') return span(1990, 2024)
      if (metric === 'since1990') return span(1990, 2025)
      if (metric === 'person') return span(1950, 2025)
      if (metric === 'landUse') return span(1850, 2025)
      if (metric.startsWith('ch4') || metric.startsWith('n2o')) return span(1970, 2025)
      return span(1750, 2025)
    case 'water':
      if (hash === '#irrigation') return datedPanel({ key, hash, year })
      if (!['#account', '#water-comparison'].includes(hash)) return
      break
    case 'land':
      if (hash === '#harvest' || (!hash && q.has('crop') && q.get('field') === 'difference'))
        return datedPanel({ key, hash: '#harvest', year })
      if (hash !== '#land-account' && hash !== '#land-comparison') return
      break
    case 'forests':
      if (hash === '#inventory' || hash === '#removals') return datedPanel({ key, hash, year })
      return metric && inventory(metric).dates.includes(year) ? 'year' : undefined
    case 'oceans':
      if (hash === '#fleet') return datedPanel({ key, hash, year })
      if (hash !== '#grounds') return
      break
    case 'fuels':
      if (!q.has('fuel') || metric) return
      break
    case 'population':
      if (hash && hash !== '#population') return datedPanel({ key, hash, year })
      break
    case 'conflict':
      if (hash === '#records') return datedPanel({ key, hash, year })
      if (hash === '#peacemaking') return span(1990, 2025)
      break
    case 'politics':
      if (isEurope(metric)) return silc[metric].years.includes(year) ? 'year' : undefined
      if (isMemberMeasure(metric)) return memberYears(metric).includes(year) ? 'year' : undefined
      if (['government', 'voiceGap'].includes(metric)) return [2021, 2023, 2025].includes(year) ? 'year' : undefined
      if (['law', 'corruption', 'expression', 'polarization', 'elections'].includes(metric)) return span(1946, 2025)
      if (!['turnout', 'women', 'governing'].includes(metric)) return
      break
    case 'migration':
      if (hash === '#flows' && year === 2025 && q.get('movesSource') !== 'register') return
      if (!['#stocks', '#partners'].includes(hash)) return datedPanel({ key, hash, year })
      break
    case 'relations':
      if (hash === '#institutions') return datedPanel({ key, hash, year })
      if (hash === '#missions') return span(1960, 2025)
      if (hash === '#peacekeeping') return year === 2026 ? 'year' : span(1990, 2020)
      if (hash === '#cooperation') return span(1980, 2010)
      if (hash === '#treaties') return span(1958, 2023)
      break
    case 'lebanon':
      if (hash === '#districts') return year === 2018 || year === 2022 ? 'year' : undefined
      if (hash === '#switzerland') return
      if (hash === '#incidents') return span(1989, 2025)
      if (q.get('period') === 'taif') return span(1985, 1990)
      break
    default:
      return
  }
  return acceptsYear({ key, year }) ? 'year' : undefined
}
