import type { RawAnswer } from '../src/model/ask.ts'

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

/** Sends one request to OpenRouter's Decisions API and returns its answers; retries when the API is busy. */
export async function askDecisions({ body, key }: { body: object; key: string }): Promise<Record<string, RawAnswer>> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch('https://openrouter.ai/api/alpha/decisions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (response.ok) return ((await response.json()) as { answers?: Record<string, RawAnswer> }).answers ?? {}
    if ((response.status === 429 || response.status >= 500) && attempt < 5) {
      await wait(5000 * attempt)
      continue
    }
    throw new Error(`the Decisions API answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
  }
}
