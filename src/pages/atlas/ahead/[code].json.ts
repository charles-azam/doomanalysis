import { aheadFileOf } from '../../../data/atlas/world-map.ts'
import { pastAndFuture } from '../../../data/atlas/measures.ts'

export const getStaticPaths = () => pastAndFuture.map(({ code }) => ({ params: { code: code } }))
export const GET = ({ params }: { params: { code: 'life' | 'income' | 'people' } }) => Response.json(aheadFileOf({ code: params.code }))
