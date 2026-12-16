import { components, deployments, evidence, firstNineMonths, market, quarterOver, reviewDate, target } from '../../../data/robotics.ts'
import { atlasSources as references, indexMethod, milestones, parts, abilityAxes, futureTests, experiments, checks, handEvidence } from '../../../data/robot-atlas.ts'
import { carInputs, comparisons, productionMethod, mechanics, torque, jointSetYield, skillPaths, pace, finger, fingerLoad, recoveryTest } from '../../../model/robot-atlas.ts'
import { occupations, workSample, workMethod, workView } from '../../../data/robot-work.ts'
import {
  assumptions, currentScale, method, projections, requirements, scaleTest, scenarios, siteCases, warehouse,
} from '../../../model/robotics-research.ts'

export function GET() {
  return Response.json({
    reviewDate, references, deployments,
    inventedCapabilityIndex: { indexMethod, abilityAxes, milestones, pace, experiments, recoveryTest, futureTests, skillPaths },
    engineering: { scope: 'Examples from different machines. Each market has its own denominator.', components, evidence, parts, proposedTests: checks, handEvidence,
      illustration: { mechanics, torqueNm: torque, jointSetYield, finger, fingerLoad } },
    carProductionComparison: { carInputs, comparisons, productionMethod },
    usOccupationStressTest: { occupations, workSample, workMethod, workView },
    globalHumanoidShipmentSharesQ3_2026: { source: 'tracker', unitsOver: quarterOver, unit: 'percent', vendors: market },
    illustrativeFleetScenarios: {
      assumptions: currentScale, baseSource: 'tracker', janSep2026UnitsOver: firstNineMonths,
      method: 'Annualise the nine-month lower bound and round to one significant digit. All shipments enter service for ten years.',
      growthUnit: 'fraction per year', finalRowFleetTarget: target, projections,
      annualInputsAtTarget: { ...scaleTest, motorCountSource: 'unitree', requirements },
    },
    illustrativeWorkScenarios: {
      assumptions, method, employmentSource: 'employment', scenarios,
      fixedOutputExample: { warehouse, siteCases },
    },
  })
}
