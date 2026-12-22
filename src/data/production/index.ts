import type { Route } from './recipe.ts'
import { chips, robotics, batteries } from './technology.ts'
import { farm, forestry, water } from './food.ts'
import { energy, oil, nuclear, gasRoute, coalRoute, solar, wind, electricity } from './power.ts'
import { steel, copper, plastics, cement, aluminium, minerals, fertilizers } from './materials.ts'
import { transport, automotive, aviation, rail, shipping } from './movement.ts'

import { geothermal, pumped, pwr, combined, reforming, hvdc, cooling } from './conversion.ts'
import { remelt, cracking, ovens, arc, leaching, secondary, bayer, separation } from './metallurgy.ts'
import { kraft, recovery, osmosis, wastewater } from './resources.ts'
import { phosphate, clinkering, placing, pet, cartons } from './products.ts'
import { walking, grasp, drive, electrodes, recycling, blade, moduleLine, solarPower } from './machines.ts'
import { jetFuel, terminal, bulk, chilled, propulsion, turbofan, wingLine } from './logistics.ts'

export const routes: Record<string, Route[]> = {
  semiconductors: chips,
  robotics: [robotics, grasp, walking],
  agriculture: farm,
  energy: [energy, geothermal, pumped],
  oil: [oil, cracking, jetFuel],
  nuclear: [nuclear, pwr, cooling],
  'natural-gas': [gasRoute, combined, reforming],
  coal: [coalRoute, ovens, steel],
  'oil-gas-coal': [oil, gasRoute, coalRoute],
  solar: [solar, moduleLine, solarPower],
  wind: [wind, blade, hvdc],
  electricity: [electricity, hvdc, pumped],
  steel: [steel, ovens, arc],
  copper: [copper, leaching, secondary],
  'steel-copper': [steel, copper, arc, secondary],
  plastics: [plastics, pet, cartons],
  cement: [cement, clinkering, placing],
  aluminium: [aluminium, bayer, remelt],
  'critical-minerals': [minerals, separation, drive],
  fertilizers: [fertilizers, reforming, phosphate],
  batteries: [batteries, electrodes, recycling],
  transport: [transport, bulk, chilled],
  automotive: [automotive, drive, batteries],
  aviation: [aviation, turbofan, wingLine],
  railways: [rail, bulk, terminal],
  shipping: [shipping, terminal, propulsion],
  forestry: [forestry, kraft, recovery],
  water: [water, osmosis, wastewater],
}

// A stage can be opened up as another diagram on the same page.
// An industry link is independent of this, e.g. a battery in the car has both.
export const detailRoutes: Record<string, Record<string, string>> = {
  joint: { 'Touch sensing': grasp.id, 'Servo motor': grasp.id, Simulation: walking.id, Validation: walking.id },
  refinery: { Conversion: cracking.id, 'Other cuts': jetFuel.id },
  reactor: { Reactor: pwr.id, 'Turbine hall': pwr.id },
  pwr: { Condenser: cooling.id, 'Cooling loop': cooling.id },
  cooling: { 'Heat exchange': pwr.id },
  lng: { 'Gas turbine': combined.id, Processing: reforming.id },
  steam: { 'Coking coal': ovens.id },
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
}
