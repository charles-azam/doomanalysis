import file from '../../../data/century/leaving.json'
import { leavingView, type LeavingFile } from '../../../model/society/leaving.ts'

export function GET() {
  return Response.json(leavingView({ file: file as LeavingFile }))
}
