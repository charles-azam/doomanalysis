// Build-time only. Each route unwraps its own compact import.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

export function archiveText(name: string) {
  return gunzipSync(readFileSync('src/data/atlas/relations/' + name + '.json.gz')).toString('utf-8')
}

export function records<T>(name: string) {
  return JSON.parse(archiveText(name)) as Record<string, T>
}

export function jsonArchive(name: string) {
  return new Response(archiveText(name), { headers: { 'Content-Type': 'application/json' } })
}
