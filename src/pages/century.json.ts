import { content, digest } from '../chronicle/edition.ts'
import { threads, desks } from '../chronicle/story.ts'
export function GET() {
  const files = ['brief.md', 'packet.json', 'world.md', 'prompts.md', ...[...threads, ...desks].map((t) => t + '.psv')]
  return Response.json({
    edition: 1,
    kind: 'Fiction',
    authorSelection: 'gpt-6.3-astra',
    reasoningEffort: 'high',
    topics: threads,
    desks,
    license: 'Wikipedia excerpts by English Wikipedia contributors, CC BY-SA 4.0. Revision IDs in packet.json.',
    files: files.map((name) => ({ name, sha256: digest(name), text: content(name) })),
  })
}
