import { deployments, firstNineMonths, market, quarterOver, reviewDate, sources, target } from '../../../data/robotics.ts'
import { currentScale, projections } from '../../../model/robotics-research.ts'

export function GET() {
  return Response.json({
    reviewDate, references: sources, deployments,
    globalHumanoidShipmentSharesQ3_2026: { source: 'tracker', unitsOver: quarterOver, unit: 'percent', vendors: market },
    illustrativeFleetScenarios: {
      assumptions: currentScale, baseSource: 'tracker', janSep2026UnitsOver: firstNineMonths,
      method: 'Annualise the nine-month lower bound and round to one significant digit. All shipments enter service for ten years.',
      growthUnit: 'fraction per year', finalRowFleetTarget: target, projections,
    },
  })
}
