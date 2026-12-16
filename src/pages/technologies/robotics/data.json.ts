import { companies, commitments, constraints, countries, deployments, machines, milestones, references, reviewDate, topics } from '../../../data/robotics/library.ts'
import { vendors } from '../../../data/robotics.ts'
import { currentScale, projections } from '../../../model/robotics-research.ts'

export function GET() {
  return Response.json({
    reviewDate, references,
    specifications: { missing: '—', units: 'Metric units. Converted values rounded using 2.54 cm per inch and 0.45359237 kg per pound.', machines },
    companies, globalHumanoidShipmentSharesQ3_2026: { source: 'tracker', unit: 'percent', vendors },
    deployments, industrialRobotsPer10000ManufacturingWorkers2025: { source: 'density', countries },
    topics, constraints, milestones, commitments,
    illustrativeFleetScenarios: { assumptions: currentScale, growthUnit: 'fraction per year', projections },
  })
}
