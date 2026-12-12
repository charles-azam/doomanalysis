import cohorts from '../../research/astra/national/cohorts.json' with { type: 'json' }
export const GET = () => Response.json(cohorts)
