import type { Route } from './recipe.ts'
import { chips, robotics, batteries } from './technology.ts'
import { farm, forestry, water } from './food.ts'
import { energy, oil, nuclear, gasRoute, coalRoute, solar, wind, electricity } from './power.ts'
import { steel, copper, plastics, cement, aluminium, minerals, fertilizers } from './materials.ts'
import { transport, automotive, aviation, rail, shipping } from './movement.ts'
import { medicineRoutes, saline, eggVaccine } from './medicine.ts'

import { geothermal, pumped, pwr, combined, reforming, hvdc, cooling } from './conversion.ts'
import { remelt, cracking, ovens, arc, leaching, secondary, bayer, separation } from './metallurgy.ts'
import { kraft, recovery, osmosis, wastewater } from './resources.ts'
import { phosphate, clinkering, placing, pet, cartons } from './products.ts'
import { walking, grasp, drive, electrodes, recycling, blade, moduleLine, solarPower } from './machines.ts'
import { jetFuel, terminal, bulk, chilled, propulsion, turbofan, wingLine } from './logistics.ts'

import { towerBlock, frameHouse, brickHouse, modules, stagedHouse, retrofit } from './housing.ts'
import { airlift, shipyard, satcom, depot } from './defense.ts'
import { hydro, bwr, landwind, solarHeat, heatPump, gridCell } from './generation.ts'
import { milkLine, aquifer, potash, pellets, washCoal, directIron, extrusion, blend } from './primary.ts'
import {
  siliconCarbide,
  proteus,
  moulding,
  lithiumBrine,
  hybrid,
  electricRail,
  conversionFreight,
  gasShip,
  autoRobot,
  renewDiesel,
  furnaceHeat,
  electrolysis,
} from './alternatives.ts'

// Group methods by what the reader is trying to understand. Details of one
// process live alongside alternatives without implying they make the same product.
export const routeGroups: Record<string, Record<string, Route[]>> = {
  semiconductors: { Products: [chips[0], chips[2], siliconCarbide], Fabrication: [chips[1]] },
  robotics: { Machines: [robotics, autoRobot, proteus], Capabilities: [grasp, walking] },
  defense: { Programmes: [airlift, shipyard, satcom], Sustainment: [depot] },
  agriculture: {
    Products: [...farm, milkLine],
    Inputs: [fertilizers, phosphate, potash],
    Distribution: [bulk, chilled],
  },
  energy: {
    Electricity: [energy, coalRoute, nuclear, hydro, landwind, wind, solar, solarHeat, geothermal],
    Heat: [heatPump, furnaceHeat, pellets],
    Fuels: [oil, gasRoute, renewDiesel, electrolysis],
    Storage: [pumped, gridCell],
  },
  electricity: {
    Networks: [electricity, hvdc],
    Generation: [combined, coalRoute, nuclear, hydro, landwind, wind, solar, solarHeat, geothermal],
    Storage: [pumped, gridCell],
  },
  oil: { Products: [oil, jetFuel, renewDiesel], Refining: [cracking] },
  nuclear: { 'Fuel supply': [nuclear], 'Reactor designs': [pwr, bwr], 'Heat rejection': [cooling] },
  'natural-gas': { Distribution: [gasRoute, gasShip], Uses: [combined, furnaceHeat, reforming, plastics] },
  coal: { Uses: [coalRoute, ovens], Preparation: [washCoal], Downstream: [steel] },
  'oil-gas-coal': { Fuels: [oil, gasRoute, coalRoute], 'Industrial uses': [plastics, reforming, ovens] },
  solar: { Generation: [solar, solarHeat], Components: [moduleLine, solarPower], Storage: [gridCell] },
  wind: { Sites: [wind, landwind], Components: [blade, hvdc, minerals] },
  steel: { Steelmaking: [steel, arc, directIron], Inputs: [ovens] },
  copper: { Production: [copper, leaching, secondary], Uses: [drive, hvdc] },
  'steel-copper': { Steel: [steel, arc, directIron], Copper: [copper, secondary, leaching] },
  plastics: { Products: [plastics, moulding], Recycling: [pet, cartons] },
  cement: { Binders: [cement, blend], Production: [clinkering, placing] },
  aluminium: { Products: [aluminium, extrusion], Inputs: [bayer, remelt] },
  housing: {
    'New homes': [towerBlock, frameHouse, brickHouse, modules, stagedHouse],
    'Existing homes': [retrofit, heatPump],
    Materials: [forestry, placing],
  },
  'critical-minerals': {
    Materials: [minerals, lithiumBrine, copper],
    Refining: [separation],
    Demand: [drive, batteries],
  },
  fertilizers: { Nutrients: [fertilizers, phosphate, potash], 'Hydrogen supply': [reforming, electrolysis] },
  batteries: { Applications: [batteries, gridCell, electricRail], Production: [lithiumBrine, electrodes, recycling] },
  transport: {
    Freight: [transport, bulk, chilled, gasShip, conversionFreight],
    Passengers: [electricRail, automotive, aviation],
  },
  automotive: { Vehicles: [automotive, hybrid], Subsystems: [drive, batteries], Factory: [autoRobot] },
  aviation: {
    Aircraft: [aviation, conversionFreight, airlift],
    Components: [turbofan, wingLine],
    Service: [jetFuel, depot],
  },
  railways: { Services: [rail, bulk, electricRail], Interchange: [terminal] },
  shipping: { Cargo: [shipping, gasShip], Operations: [terminal, propulsion], Shipbuilding: [shipyard] },
  forestry: { Products: [forestry, kraft, pellets], 'Chemical recovery': [recovery] },
  water: { Supply: [water, aquifer, osmosis], Treatment: [wastewater] },
  medicine: medicineRoutes,
}
export const routes: Record<string, Route[]> = Object.fromEntries(
  Object.entries(routeGroups).map(([slug, groups]) => [slug, Object.values(groups).flat()]),
)
// A stage can be opened up as another diagram on the same page.
// An industry link is independent of this, e.g. a battery in the car has both.
export const detailRoutes: Record<string, Record<string, string>> = {
  wheat: { Nitrogen: fertilizers.id, 'Grain elevator': bulk.id },
  milkLine: { 'Cold chain': chilled.id },
  landwind: { Rotor: blade.id },
  bwr: { Condenser: cooling.id },
  hybrid: { 'Electric drive': drive.id },
  directIron: { Melting: arc.id },
  solarPower: { 'Storage option': gridCell.id },
  electricRail: { 'Battery section': batteries.id },
  reforming: { 'Alternative feed': electrolysis.id, Synthesis: fertilizers.id },
  electrolysis: { Ammonia: fertilizers.id },
  conversionFreight: { 'Used aircraft': aviation.id },
  joint: { 'Touch sensing': grasp.id, 'Servo motor': grasp.id, Simulation: walking.id, Validation: walking.id },
  refinery: { Conversion: cracking.id, 'Other cuts': jetFuel.id },
  reactor: { Reactor: pwr.id, 'Turbine hall': pwr.id },
  pwr: { Condenser: cooling.id, 'Cooling loop': cooling.id },
  cooling: { 'Heat exchange': pwr.id },
  lng: { 'LNG carrier': gasShip.id, 'Gas turbine': combined.id, Processing: reforming.id },
  steam: { 'Coking coal': ovens.id, 'Coal mine': washCoal.id },
  ovens: { Ironmaking: steel.id },
  pv: { Module: moduleLine.id, Inverter: solarPower.id, Transmission: solarPower.id },
  offshore: { Rotor: blade.id, Transmission: hvdc.id, Substation: hvdc.id },
  grid: { Transmission: hvdc.id, Balancing: pumped.id, 'Wind turbine': hvdc.id },
  'flat-steel': { 'Coke ovens': ovens.id, Scrap: arc.id },
  wire: { 'Copper scrap': secondary.id, Mining: leaching.id },
  concrete: { Kiln: clinkering.id, 'Batch plant': placing.id },
  can: { Refining: bayer.id, 'Used cans': remelt.id },
  magnet: { Separation: separation.id, Motor: drive.id },
  urea: { Reforming: reforming.id, Ammonia: reforming.id },
  phosphate: { Ammonia: reforming.id },
  cell: { 'Cell assembly': electrodes.id, Anode: electrodes.id, Cathode: electrodes.id, Recovery: recycling.id },
  vehicle: { 'Electric drive': drive.id, 'Battery pack': batteries.id },
  drive: { Battery: batteries.id },
  door: { Packing: chilled.id, 'Rail terminal': bulk.id },
  freight: { 'Rail terminal': terminal.id },
  liner: { Quayside: terminal.id, Discharge: terminal.id, 'Ocean service': propulsion.id },
  airliner: { Turbofan: turbofan.id, Powerplant: turbofan.id, Wings: wingLine.id },
  kraft: { 'Black liquor': recovery.id, Digester: recovery.id },
  recovery: { Return: kraft.id },
  antibody: { Infusion: saline.id },
  mrna: { 'Cold chain': eggVaccine.id },
  isotope: { Generator: saline.id },
  towerBlock: { 'Ready-mix': placing.id },
  frameHouse: { Lumber: forestry.id },
  modules: { 'Structural timber': forestry.id },
  retrofit: { 'Heat pump': heatPump.id },
}
