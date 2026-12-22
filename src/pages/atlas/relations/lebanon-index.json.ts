import { records } from '../../../model/relations/files.ts'
import { connections } from '../../../model/relations/lebanon-accounts.ts'
import { governmentIndex } from '../../../model/relations/lebanon-links.ts'
import type { Events, History } from '../../../model/relations/conflict.ts'

// Keep local electoral boundaries and demographic series out of the pair view.
export function GET() {
  const history = records<History>('history')
  const events = records<Events>('events').LBN
  return Response.json(governmentIndex(connections({ history, events })))
}
