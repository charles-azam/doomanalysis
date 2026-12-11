import { readFileSync } from 'node:fs'

export const GET = () =>
  new Response(readFileSync('src/atlas/scenarios.ts', 'utf8'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
