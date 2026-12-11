"""The display labels and units are editorial. Definitions and observations are read from WDI."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Indicator:
    group: str
    id: str
    code: str
    unit: str
    name: str


# Each line gives an atlas id, an exact WDI code, its unit, and a compact label.
# Keep these in chart order. Tests compare all codes to the upstream metadata.
_CATALOG = """
[people]
population|SP.POP.TOTL|people|Population
population_growth|SP.POP.GROW|%|Annual population growth
fertility|SP.DYN.TFRT.IN|births per woman|Fertility
birth_rate|SP.DYN.CBRT.IN|per 1,000 people|Births
death_rate|SP.DYN.CDRT.IN|per 1,000 people|Deaths
children|SP.POP.0014.TO.ZS|%|Population aged 0–14
working_age|SP.POP.1564.TO.ZS|%|Population aged 15–64
elderly|SP.POP.65UP.TO.ZS|%|Population aged 65+
dependency|SP.POP.DPND|per 100 aged 15–64|Children and older adults
urban|SP.URB.TOTL.IN.ZS|%|Urban population share
largest_city|EN.URB.LCTY|people|Largest city
net_migration|SM.POP.NETM|people|Net migration
migrants|SM.POP.TOTL.ZS|%|International migrant share
[geography]
area|AG.LND.TOTL.K2|km²|Land area
density|EN.POP.DNST|people per km²|Population density
forest|AG.LND.FRST.ZS|%|Forest share of land
agricultural_land|AG.LND.AGRI.ZS|%|Agricultural share of land
arable_land|AG.LND.ARBL.HA|ha|Arable land
arable_per_capita|AG.LND.ARBL.HA.PC|ha per person|Arable land per person
low_lying_land|AG.LND.EL5M.ZS|%|Land below 5 m elevation
low_lying_population|EN.POP.EL5M.ZS|%|People below 5 m elevation
[living]
consumption|NE.CON.PCAP.PP.KD|2021 international $|Household consumption per person
poverty|SI.POV.DDAY|%|Below $3 a day at 2021 PPP
poverty_middle|SI.POV.UMIC|%|Below $8.30 a day at 2021 PPP
relative_poverty|SI.DST.50MD|%|Below half the median income
gini|SI.POV.GINI|index (0–100)|Gini inequality index
bottom_income|SI.DST.FRST.20|%|Income share of bottom fifth
top_income|SI.DST.10TH.10|%|Income share of top tenth
slums|EN.POP.SLUM.UR.ZS|%|Urban residents living in slums
literacy|SE.ADT.LITR.ZS|%|Literacy aged 15+
primary_completion|SE.PRM.CMPT.ZS|%|Primary school completion
secondary_enrollment|SE.SEC.NENR|%|Net secondary school enrolment
education_spending|SE.XPD.TOTL.GD.ZS|% of GDP|Public education spending
[women]
female_life_expectancy|SP.DYN.LE00.FE.IN|years|Female life expectancy at birth
maternal_mortality|SH.STA.MMRT|per 100,000 live births|Maternal deaths, modelled
skilled_births|SH.STA.BRTC.ZS|%|Births attended by skilled staff
teen_births|SP.ADO.TFRT|births per 1,000|Fertility at ages 15–19
female_literacy|SE.ADT.LITR.FE.ZS|%|Literacy among women aged 15+
female_labor|SL.TLF.CACT.FE.ZS|%|Women aged 15+ in the labour force
female_unemployment|SL.UEM.TOTL.FE.ZS|%|Unemployment in the female labour force
unpaid_care|SG.TIM.UWRK.FE|% of day|Unpaid domestic and care work
parliament|SG.GEN.PARL.ZS|%|Seats held by women in parliament
child_marriage|SP.M18.2024.FE.ZS|%|Women aged 20–24 married by 18
early_marriage|SP.M15.2024.FE.ZS|%|Women aged 20–24 married by 15
household_decisions|SG.DMK.ALLD.FN.ZS|%|Participation in three household decisions
reproductive_autonomy|SG.DMK.SRCR.FN.ZS|%|Autonomy over reproductive decisions
partner_violence|SG.VAW.1549.ZS|%|Partner violence in the past year
fgm|SH.STA.FGMS.ZS|%|Special discrimination towards women
[health]
life_expectancy|SP.DYN.LE00.IN|years|Life expectancy at birth
infant_mortality|SP.DYN.IMRT.IN|per 1,000 live births|Infant mortality
child_mortality|SH.DYN.MORT|per 1,000 live births|Under-five mortality
physicians|SH.MED.PHYS.ZS|per 1,000 people|Physicians
hospital_beds|SH.MED.BEDS.ZS|per 1,000 people|Hospital beds
health_coverage|SH_UHC_SCI|index (0–100)|Essential health service coverage
health_spending|SH.XPD.CHEX.GD.ZS|% of GDP|Current health spending
out_of_pocket|SH.XPD.OOPC.CH.ZS|%|Out-of-pocket share of health spending
tuberculosis|SH.TBS.INCD|per 100,000 people|Tuberculosis incidence
hiv|SH.DYN.AIDS.ZS|%|HIV prevalence at ages 15–49
malaria|SH.MLR.INCD.P3|per 1,000 at risk|Malaria incidence
diabetes|SH.STA.DIAB.ZS|%|Diabetes at ages 20–79
smoking|SH.PRV.SMOK|%|Adult tobacco use
measles|SH.IMM.MEAS|%|Measles vaccination at 12–23 months
[food]
undernourishment|SN.ITK.DEFC.ZS|%|Undernourishment
food_insecurity|SN.ITK.MSFI.ZS|%|Moderate or severe food insecurity
severe_food_insecurity|SN.ITK.SVFI.ZS|%|Severe food insecurity
stunting|SH.STA.STNT.ME.ZS|%|Stunting under age five, modelled
cereal_production|AG.PRD.CREL.MT|tonnes|Cereal production
cereal_yield|AG.YLD.CREL.KG|kg per ha|Cereal yield
cereal_area|AG.LND.CREL.HA|ha|Land under cereals
fertilizer|AG.CON.FERT.ZS|kg per arable ha|Fertiliser use
food_production|AG.PRD.FOOD.XD|2014–16 = 100|Food production index
irrigation|AG.LND.IRIG.AG.ZS|%|Irrigated share of agricultural land
fisheries|ER.FSH.PROD.MT|tonnes|Fisheries production
food_imports|TM.VAL.FOOD.ZS.UN|%|Food share of merchandise imports
food_exports|TX.VAL.FOOD.ZS.UN|%|Food share of merchandise exports
[water]
water_access|SH.H2O.SMDW.ZS|%|Safely managed drinking water
basic_water|SH.H2O.BASW.ZS|%|At least basic drinking water
sanitation|SH.STA.SMSS.ZS|%|Safely managed sanitation
water_stress|ER.H2O.FWST.ZS|%|Water stress
freshwater|ER.H2O.INTR.K3|billion m³|Renewable internal freshwater
freshwater_per_capita|ER.H2O.INTR.PC|m³ per person|Internal freshwater per person
water_withdrawals|ER.H2O.FWTL.K3|billion m³|Annual freshwater withdrawals
water_agriculture|ER.H2O.FWAG.ZS|%|Agriculture share of withdrawals
water_industry|ER.H2O.FWIN.ZS|%|Industry share of withdrawals
water_households|ER.H2O.FWDM.ZS|%|Domestic share of withdrawals
[energy]
energy_per_capita|EG.USE.PCAP.KG.OE|kg oil equivalent|Primary energy per person
energy_imports|EG.IMP.CONS.ZS|%|Net energy imports as a share of energy use
electricity_per_capita|EG.USE.ELEC.KH.PC|kWh per person|Electricity consumption per person
electricity_access|EG.ELC.ACCS.ZS|%|Access to electricity
rural_electricity|EG.ELC.ACCS.RU.ZS|%|Rural access to electricity
clean_cooking|EG.CFT.ACCS.ZS|%|Access to clean cooking
energy_intensity|EG.USE.COMM.GD.PP.KD|kg oil equivalent|Energy per $1,000 of GDP at 2021 PPP
renewables|EG.FEC.RNEW.ZS|%|Renewable share of final energy
fossil_energy|EG.USE.COMM.FO.ZS|%|Fossil share of energy use
renewable_electricity|EG.ELC.RNEW.ZS|%|Renewable share of electricity
nuclear_electricity|EG.ELC.NUCL.ZS|%|Nuclear share of electricity
hydro_electricity|EG.ELC.HYRO.ZS|%|Hydro share of electricity
coal_electricity|EG.ELC.COAL.ZS|%|Coal share of electricity
gas_electricity|EG.ELC.NGAS.ZS|%|Gas share of electricity
oil_electricity|EG.ELC.PETR.ZS|%|Oil share of electricity
electricity_losses|EG.ELC.LOSS.ZS|%|Transmission and distribution losses
fuel_imports|TM.VAL.FUEL.ZS.UN|%|Fuel share of merchandise imports
fuel_exports|TX.VAL.FUEL.ZS.UN|%|Fuel share of merchandise exports
[materials]
mineral_rents|NY.GDP.MINR.RT.ZS|% of GDP|Mineral rents
mineral_depletion|NY.ADJ.DMIN.GN.ZS|% of GNI|Mineral depletion
oil_rents|NY.GDP.PETR.RT.ZS|% of GDP|Oil rents
gas_rents|NY.GDP.NGAS.RT.ZS|% of GDP|Natural gas rents
metal_imports|TM.VAL.MMTL.ZS.UN|%|Ores and metals share of goods imports
metal_exports|TX.VAL.MMTL.ZS.UN|%|Ores and metals share of goods exports
raw_imports|TM.VAL.AGRI.ZS.UN|%|Agricultural raw materials share of goods imports
raw_exports|TX.VAL.AGRI.ZS.UN|%|Agricultural raw materials share of goods exports
[economy]
gdp|NY.GDP.MKTP.CD|current US$|Gross domestic product
gdp_growth|NY.GDP.MKTP.KD.ZG|%|Annual real GDP growth
gdp_per_capita|NY.GDP.PCAP.PP.KD|2021 international $|Real GDP per person at PPP
gdp_per_capita_growth|NY.GDP.PCAP.KD.ZG|%|Annual real GDP growth per person
gdp_ppp|NY.GDP.MKTP.PP.KD|2021 international $|Real GDP at PPP
productivity|SL.GDP.PCAP.EM.KD|2021 international $|Real GDP per worker at PPP
inflation|FP.CPI.TOTL.ZG|%|Consumer price inflation
unemployment|SL.UEM.TOTL.ZS|%|Labour force unemployed
youth_unemployment|SL.UEM.1524.ZS|%|Youth labour force unemployed
labor_force|SL.TLF.TOTL.IN|people|Labour force
agriculture|NV.AGR.TOTL.ZS|% of GDP|Agriculture, forestry and fishing
industry|NV.IND.TOTL.ZS|% of GDP|Industry including construction
manufacturing|NV.IND.MANF.ZS|% of GDP|Manufacturing
services|NV.SRV.TOTL.ZS|% of GDP|Services
[finance]
debt|GC.DOD.TOTL.GD.ZS|% of GDP|Central government debt
fiscal_balance|GC.NLD.TOTL.GD.ZS|% of GDP|Government net lending or borrowing
tax_revenue|GC.TAX.TOTL.GD.ZS|% of GDP|Tax revenue
government_revenue|GC.REV.XGRT.GD.ZS|% of GDP|Revenue excluding grants
interest|GC.XPN.INTP.RV.ZS|% of revenue|Government interest payments
external_debt|DT.DOD.DECT.GN.ZS|% of GNI|External debt
debt_service|DT.TDS.DECT.GN.ZS|% of GNI|External debt service
reserves|FI.RES.TOTL.CD|current US$|Reserves including gold
import_cover|FI.RES.TOTL.MO|months|Imports covered by reserves
current_account|BN.CAB.XOKA.GD.ZS|% of GDP|Current account balance
private_credit|FS.AST.PRVT.GD.ZS|% of GDP|Domestic credit to the private sector
[trade]
imports|NE.IMP.GNFS.CD|current US$|Imports of goods and services
exports|NE.EXP.GNFS.CD|current US$|Exports of goods and services
imports_gdp|NE.IMP.GNFS.ZS|% of GDP|Imports of goods and services relative to GDP
exports_gdp|NE.EXP.GNFS.ZS|% of GDP|Exports of goods and services relative to GDP
service_imports|BM.GSR.NFSV.CD|current US$|Service imports, balance of payments
service_exports|BX.GSR.NFSV.CD|current US$|Service exports, balance of payments
income_in|BX.GSR.FCTY.CD|current US$|Primary income received
income_out|BM.GSR.FCTY.CD|current US$|Primary income paid
remittances_in|BX.TRF.PWKR.CD.DT|current US$|Remittances received
remittances_out|BM.TRF.PWKR.CD.DT|current US$|Remittances paid
fdi_in|BX.KLT.DINV.CD.WD|current US$|Net foreign direct investment inflows
fdi_out|BM.KLT.DINV.CD.WD|current US$|Net foreign direct investment outflows
high_tech|TX.VAL.TECH.MF.ZS|%|High-tech share of manufactured exports
[infrastructure]
internet|IT.NET.USER.ZS|%|People using the internet
broadband|IT.NET.BBND.P2|per 100 people|Fixed broadband subscriptions
mobile|IT.CEL.SETS.P2|per 100 people|Mobile subscriptions
rail|IS.RRS.TOTL.KM|route-km|Rail lines
ports|IS.SHP.GOOD.TU|TEU|Container port traffic
air_freight|IS.AIR.GOOD.MT.K1|million tonne-km|Air freight
outages|IC.ELC.OUTG.ZS|%|Firms experiencing power outages
research_spending|GB.XPD.RSDV.GD.ZS|% of GDP|Research and development spending
researchers|SP.POP.SCIE.RD.P6|per million people|Researchers
patents|IP.PAT.RESD|applications|Resident patent applications
[institutions]
government_effectiveness|GOV_WGI_GE_SC|score (0–100)|Government effectiveness
corruption_control|GOV_WGI_CC_SC|score (0–100)|Control of corruption
rule_of_law|GOV_WGI_RL_SC|score (0–100)|Rule of law
political_stability|GOV_WGI_PV_SC|score (0–100)|Political stability
regulatory_quality|GOV_WGI_RQ_SC|score (0–100)|Regulatory quality
voice|GOV_WGI_VA_SC|score (0–100)|Voice and accountability
bribery|IC.FRM.BRIB.ZS|%|Firms facing bribe requests
[climate]
co2_per_capita|EN.GHG.CO2.PC.CE.AR5|t CO₂e per person|CO₂ per person excluding land use
co2|EN.GHG.CO2.MT.CE.AR5|Mt CO₂e|CO₂ excluding land use
ghg|EN.GHG.ALL.MT.CE.AR5|Mt CO₂e|Greenhouse gases excluding land use
ghg_including_land|EN.GHG.ALL.LU.MT.CE.AR5|Mt CO₂e|Greenhouse gases including land use
co2_electricity|EN.GHG.CO2.PI.MT.CE.AR5|Mt CO₂e|CO₂ from the power industry
co2_transport|EN.GHG.CO2.TR.MT.CE.AR5|Mt CO₂e|CO₂ from transport
methane|EN.GHG.CH4.MT.CE.AR5|Mt CO₂e|Methane excluding land use
pm25|EN.ATM.PM25.MC.M3|µg/m³|Annual exposure to PM2.5
[security]
homicide|VC.IHR.PSRC.P5|per 100,000 people|Intentional homicides
battle_deaths|VC.BTL.DETH|people|Battle-related deaths
refugees_hosted|SM.POP.RHCR.EA|people|Refugees hosted under UNHCR mandate
refugees_abroad|SM.POP.RHCR.EO|people|Refugees abroad under UNHCR mandate
asylum_seekers|SM.POP.ASYS.EA|people|Asylum seekers hosted
displaced|SM.POP.IDPC|people|Internally displaced people
conflict_displacement|VC.IDP.NWCV|cases|New conflict displacements
disaster_displacement|VC.IDP.NWDS|cases|New disaster displacements
"""


def catalogue() -> list[Indicator]:
    group = ""
    result: list[Indicator] = []
    for line in _CATALOG.strip().splitlines():
        if line.startswith("["):
            group = line.strip("[]")
        else:
            identifier, code, unit, name = line.split("|")
            result.append(Indicator(group=group, id=identifier, code=code, unit=unit, name=name))
    return result
