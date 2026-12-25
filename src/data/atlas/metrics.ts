// Observations only. Units describe the values returned by WDI, before display rounding.
export const indicators = {
  Economy: [
    ['NY.GDP.MKTP.CD', 'GDP', 'USD'],
    ['NY.GDP.PCAP.CD', 'GDP per person', 'USD'],
    ['NY.GDP.PCAP.PP.CD', 'GDP per person · PPP', 'intl $'],
    ['NY.GDP.MKTP.KD.ZG', 'Real GDP growth', '%'],
    ['FP.CPI.TOTL.ZG', 'Consumer inflation', '%'],
    ['SL.UEM.TOTL.ZS', 'Unemployment', '%'],
    ['NE.GDI.TOTL.ZS', 'Capital formation', '% GDP'],
    ['BX.KLT.DINV.WD.GD.ZS', 'Foreign investment inflows', '% GDP'],
    ['NV.AGR.TOTL.ZS', 'Agriculture, forestry & fishing', '% GDP'],
    ['NV.IND.MANF.ZS', 'Manufacturing', '% GDP'],
    ['NV.SRV.TOTL.ZS', 'Services', '% GDP'],
    ['NE.EXP.GNFS.ZS', 'Exports of goods & services', '% GDP'],
    ['NE.IMP.GNFS.ZS', 'Imports of goods & services', '% GDP'],
    ['BN.CAB.XOKA.GD.ZS', 'Current account', '% GDP'],
    ['BX.TRF.PWKR.DT.GD.ZS', 'Remittances received', '% GDP'],
  ],
  Population: [
    ['SP.POP.TOTL', 'Population', 'people'],
    ['SP.POP.GROW', 'Population growth', '%'],
    ['EN.POP.DNST', 'Population density', 'people/km²'],
    ['SP.URB.TOTL.IN.ZS', 'Urban population', '%'],
    ['SP.DYN.TFRT.IN', 'Fertility', 'births/woman'],
    ['SP.POP.65UP.TO.ZS', 'Age 65 and over', '%'],
    ['SP.POP.0014.TO.ZS', 'Under age 15', '%'],
    ['SM.POP.NETM', 'Net migration', 'people'],
  ],
  'Land & food': [
    ['AG.LND.TOTL.K2', 'Land area', 'km²'],
    ['AG.LND.FRST.K2', 'Forest area', 'km²'],
    ['AG.LND.FRST.ZS', 'Forest cover', '% land'],
    ['AG.LND.ARBL.HA', 'Arable land', 'ha'],
    ['AG.LND.ARBL.ZS', 'Arable share', '% land'],
    ['AG.LND.ARBL.HA.PC', 'Arable land per person', 'ha'],
    ['AG.PRD.CREL.MT', 'Cereal production', 't'],
    ['AG.YLD.CREL.KG', 'Cereal yield', 'kg/ha'],
    ['AG.CON.FERT.ZS', 'Fertilizer per arable hectare', 'kg/ha'],
    ['SL.AGR.EMPL.ZS', 'Jobs in agriculture', '% jobs'],
    ['NV.AGR.TOTL.CD', 'Agriculture, forestry & fishing value added', 'USD'],
    ['ER.H2O.FWST.ZS', 'Freshwater stress', '%'],
    ['ER.H2O.INTR.PC', 'Renewable internal water per person', 'm³'],
  ],
  'Living conditions': [
    ['WHR', 'Life satisfaction', '/10'],
    ['SP.DYN.LE00.IN', 'Life expectancy', 'years'],
    ['SH.DYN.MORT', 'Under-five mortality', '/1,000 births'],
    ['VC.IHR.PSRC.P5', 'Intentional homicides', '/100k'],
    ['SH.H2O.SMDW.ZS', 'Safely managed drinking water', '%'],
    ['SH.STA.SMSS.ZS', 'Safely managed sanitation', '%'],
    ['EG.ELC.ACCS.ZS', 'Electricity access', '%'],
    ['IT.NET.USER.ZS', 'Internet use', '%'],
    ['EN.ATM.PM25.MC.M3', 'Exposure to fine particles', 'µg/m³'],
    ['SH.XPD.CHEX.PC.CD', 'Health spending per person', 'USD'],
    ['SN.ITK.DEFC.ZS', 'Undernourishment', '%'],
  ],
  'Women’s rights & outcomes': [
    ['GD_WBL_OVL_LAW', 'Women’s economic rights in law', '/100'],
    ['SG.GEN.PARL.ZS', 'Seats held by women', '% parliament'],
    ['SL.TLF.CACT.FE.ZS', 'Female labour force participation', '% ages 15+'],
    ['SP.DYN.LE00.FE.IN', 'Female life expectancy', 'years'],
    ['SH.STA.MMRT', 'Maternal mortality', '/100k births'],
    ['SP.ADO.TFRT', 'Adolescent birth rate', '/1,000 ages 15–19'],
    ['SP.M18.2024.FE.ZS', 'Women married before 18', '% ages 20–24'],
  ],
  'Industry & energy': [
    ['NV.IND.MANF.CD', 'Manufacturing value added', 'USD'],
    ['NV.SRV.TOTL.CD', 'Services value added', 'USD'],
    ['SL.IND.EMPL.ZS', 'Jobs in industry', '% jobs'],
    ['EG.USE.ELEC.KH.PC', 'Power use per person', 'kWh'],
    ['EG.ELC.RNEW.ZS', 'Renewable electricity', '% generation'],
    ['EG.USE.COMM.FO.ZS', 'Fossil fuels in energy use', '%'],
    ['EG.IMP.CONS.ZS', 'Net energy imports', '% energy use'],
    ['GB.XPD.RSDV.GD.ZS', 'Research & development', '% GDP'],
    ['IS.SHP.GOOD.TU', 'Container port traffic', 'TEU'],
    ['IS.AIR.PSGR', 'Air passengers carried', 'passengers'],
  ],
  'Goods exports': [
    ['TX.VAL.FOOD.ZS.UN', 'Food', '% exports'],
    ['TX.VAL.FUEL.ZS.UN', 'Fuels', '% exports'],
    ['TX.VAL.MMTL.ZS.UN', 'Ores & metals', '% exports'],
    ['TX.VAL.MANF.ZS.UN', 'Manufactures', '% exports'],
    ['TX.VAL.AGRI.ZS.UN', 'Agricultural raw materials', '% exports'],
    ['TX.VAL.TECH.CD', 'High-tech exports', 'USD'],
  ],
  'Goods imports': [
    ['TM.VAL.FOOD.ZS.UN', 'Food', '% imports'],
    ['TM.VAL.FUEL.ZS.UN', 'Fuels', '% imports'],
    ['TM.VAL.MMTL.ZS.UN', 'Ores & metals', '% imports'],
    ['TM.VAL.MANF.ZS.UN', 'Manufactures', '% imports'],
    ['TM.VAL.AGRI.ZS.UN', 'Agricultural raw materials', '% imports'],
  ],
} as const
export const metrics = Object.values(indicators).flat()
// The page carries 2015 onwards. Earlier years arrive one indicator at a time from /atlas/series/.
export const firstYear = 2015
export const lastYear = 2025
export const historyStart = 1960
export const imf = 'https://data.imf.org/Datasets/IMTS'
export const whr = 'https://www.worldhappiness.report/data-sharing/'
export const whrData = 'https://files.worldhappiness.report/WHR26_Data_Figure_2.1.xlsx'
export const tradeData =
  'https://api.imf.org/external/sdmx/2.1/data/IMF.STA,IMTS/.XG_FOB_USD+MG_CIF_USD+MG_FOB_USD..A?startPeriod=2025&endPeriod=2025&detail=dataonly'
export const sourceFor = ({ code, iso2 }: { code: string; iso2?: string }) =>
  code === 'WHR' ? whr : 'https://data.worldbank.org/indicator/' + code + (iso2 ? '?locations=' + iso2 : '')
export type Series = (number | null)[]
export type Trade = { exports: Record<string, number>; imports: Record<string, number>; basis: 'CIF' | 'mirror' }
export type Economy = {
  name: string
  point?: [number, number]
  id: string
  iso2: string
  numeric: string
  series: Record<string, Series>
}
