import type { AheadMeasure } from '../../model/world-map.ts'
import type { Sense } from '../../model/map-steps.ts'

/** The classes of a population, the same on the record and in the futures. */
const peopleEdges = [1e6, 5e6, 2e7, 5e7, 1e8, 2e8, 5e8]
/** The three figures of the world map that run on into the simulation, with the edges of their colours. */
export const pastAndFuture: AheadMeasure[] = [
  { code: 'life', name: 'Life expectancy', unit: 'years', says: 'Years, for a child born in that year', sense: 'better', edges: [60, 70, 75, 80] },
  { code: 'income', name: 'Income per person', unit: 'USD', says: 'A year, in 2021 dollars, for what a dollar buys in the United States', sense: 'better', edges: [3000, 10_000, 20_000, 50_000] },
  { code: 'people', name: 'People', unit: 'people', says: 'Inhabitants', sense: 'more', edges: peopleEdges },
]
/** Where more of a measured figure is a better or a worse life. The others are amounts, and take the colours of an amount. */
export const senses: Record<string, Sense> = {
  'NY.GDP.PCAP.CD': 'better', 'NY.GDP.PCAP.PP.CD': 'better', 'NY.GDP.MKTP.KD.ZG': 'better', 'WHR': 'better', 'SP.DYN.LE00.IN': 'better', 'SP.DYN.LE00.FE.IN': 'better', 'SH.H2O.SMDW.ZS': 'better',
  'SH.STA.SMSS.ZS': 'better', 'EG.ELC.ACCS.ZS': 'better', 'IT.NET.USER.ZS': 'better', 'SH.XPD.CHEX.PC.CD': 'better', 'GD_WBL_OVL_LAW': 'better',
  'FP.CPI.TOTL.ZG': 'worse', 'SL.UEM.TOTL.ZS': 'worse', 'SH.DYN.MORT': 'worse', 'VC.IHR.PSRC.P5': 'worse', 'SN.ITK.DEFC.ZS': 'worse', 'EN.ATM.PM25.MC.M3': 'worse', 'SH.STA.MMRT': 'worse',
  'SP.M18.2024.FE.ZS': 'worse', 'ER.H2O.FWST.ZS': 'worse',
}
/** Edges chosen by hand, where the rule for the others would hide what matters. */
export const edges: Record<string, number[]> = {
  'SP.DYN.LE00.IN': [60, 70, 75, 80], 'SP.DYN.LE00.FE.IN': [60, 70, 75, 80], 'WHR': [4, 5, 6, 7], 'SH.H2O.SMDW.ZS': [25, 50, 75, 95], 'SH.STA.SMSS.ZS': [25, 50, 75, 95],
  'EG.ELC.ACCS.ZS': [25, 50, 75, 95], 'IT.NET.USER.ZS': [25, 50, 75, 90], 'NY.GDP.MKTP.KD.ZG': [0, 2, 4, 6], 'FP.CPI.TOTL.ZG': [2, 5, 10, 25], 'SP.DYN.TFRT.IN': [1.5, 2.1, 3, 5],
  'BX.KLT.DINV.WD.GD.ZS': [-2, 0, 2, 5, 10], 'SP.POP.TOTL': peopleEdges,
  // China, the United States, Germany, France and Poland each have a class of their own: the first makes 30 times as much as the last.
  'NV.IND.MANF.CD': [2e9, 1e10, 5e10, 2e11, 5e11, 1e12, 3e12],
}
