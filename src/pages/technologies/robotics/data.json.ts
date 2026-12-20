import { boundary, mapScope, supplyGroups, supplyPlaces, supplySources } from '../../../data/robot-supply.ts'
import { supplyStress } from '../../../model/robot-supply.ts'
import { modelHistory, horizon, partHistory, factoryReports, factoryEvidence, siMechanisms } from '../../../data/robot-research.ts'
import { engineeringTests, stressInputs, offers, lineExample } from '../../../model/robot-atlas.ts'
import { components, deployments, evidence, firstNineMonths, firstHalf, profiles, productExamples, market, quarterOver, reviewDate, target } from '../../../data/robotics.ts'
import { atlasSources as references, indexMethod, milestones, parts, abilityAxes, experiments, checks, handEvidence } from '../../../data/robot-atlas.ts'
import { carInputs, comparisons, productionMethod, mechanics, torque, jointSetYield, pace, finger, fingerLoad, recoveryTest } from '../../../model/robot-atlas.ts'
import { labourThreshold, studies } from '../../../model/robot-work.ts'
import { shiftMethod, shiftInputs } from '../../../data/robot-work.ts'
import {
  shipmentMethod, shipmentComparison, currentScale, projections, fleetSeries, requirements, scaleTest,
} from '../../../model/robotics-research.ts'

export function GET() {
  return Response.json({
    schemaVersion: 2, reviewDate, references, deployments, modelHistory, horizon,
    supplyMap: { boundary, mapScope, groups: supplyGroups, places: supplyPlaces, sources: supplySources, stress: supplyStress },
    advertisedPrices: offers,
    inventedCapabilityIndex: { indexMethod, abilityAxes, milestones, pace, experiments, recoveryTest },
    engineering: { scope: 'Examples from different machines. Each market has its own denominator.', components, evidence, parts, partHistory, engineeringTests, stressInputs, proposedTests: checks, handEvidence,
      illustration: { mechanics, torqueNm: torque, jointSetYield, finger, fingerLoad } },
    factoryReports,
    carProductionComparison: { factoryEvidence, lineExample, carInputs, comparisons, productionMethod },
    globalHumanoidMarketH1_2026: firstHalf, vendorNotesQ3_2026: profiles, productExamples,
    globalHumanoidShipmentSharesQ3_2026: { source: 'tracker', unitsOver: quarterOver, unit: 'percent', vendors: market,
      estimates: { method: shipmentMethod, byMaker: shipmentComparison.map(({name, approxUnits}) => ({name, approxUnits})) } },
    illustrativeFleetScenarios: {
      assumptions: currentScale, baseSource: 'tracker', janSep2026UnitsOver: firstNineMonths,
      method: 'Solve for the constant growth needed to hit the hypothetical fleet target. Annualise the nine-month lower bound and round to one significant digit. All shipments enter service for ten years.',
      growthUnit: 'fraction per year', finalRowFleetTarget: target, projections, fleetSeries,
      annualInputsAtTarget: { ...scaleTest, motorCountSource: 'unitree', requirements },
    },
    illustrativeWorkScenarios: { labourThreshold, shiftInputs, shiftMethod, lineTimingSource: 'wrist', siMechanisms, studies },
  })
}
