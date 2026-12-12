import { countries, indicators } from '../../../atlas/data.ts'
import { countryHistory } from '../../../atlas/country-history.ts'

export const getStaticPaths = () => indicators.map(({ id }) => ({ params: { id } }))
export const GET = ({ params }: { params: { id: string } }) =>
  Response.json(countryHistory({ id: params.id, countries }))
