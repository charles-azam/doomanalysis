import { components, deployments, evidence, firstNineMonths, market, quarterOver, reviewDate, references, target } from '../../../data/robotics.ts'
import {
  assumptions, currentScale, method, projections, requirements, scaleTest, scenarios, siteCases, warehouse,
} from '../../../model/robotics-research.ts'

export function GET() {
  return Response.json({
    reviewDate, references, deployments,
    engineering: { scope: 'Examples from different machines', components, evidence },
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
