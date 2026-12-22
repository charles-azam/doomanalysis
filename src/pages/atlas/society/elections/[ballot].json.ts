import { book } from '../../../../data/atlas/society/books.ts'
import { ballotKeys, type VoteBook, type Ballot } from '../../../../model/society/votes.ts'

const elections = book<VoteBook>({ name: 'sweden-votes' })
export function getStaticPaths() {
  return ballotKeys.map((ballot) => ({ params: { ballot } }))
}
export function GET({ params }: { params: { ballot: Ballot } }) {
  return Object.hasOwn(elections, params.ballot)
    ? Response.json(elections[params.ballot])
    : new Response(null, { status: 404 })
}
