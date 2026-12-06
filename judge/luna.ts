/**
 * GPT-6 Luna, the language model Charles allowed on 6 December 2026 for work that gives no chance: proposing what
 * Jev is asked about (each proposal enters only with a sentence quoted word for word from Wikipedia, checked by code)
 * and reading Jev's answers for questions it may have misread. Every chance on the site still comes from Jev.
 */
export const lunaModel = 'openai/gpt-6-luna'

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms))

export type JsonSchema = { name: string; schema: object }

/** One request through OpenRouter's chat API, answered as JSON in the given schema; retries when the API is busy. */
export async function askLuna({ system, prompt, schema, key }: { system: string; prompt: string; schema: JsonSchema; key: string }): Promise<unknown> {
  const body = {
    model: lunaModel,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_schema', json_schema: { name: schema.name, strict: true, schema: schema.schema } },
  }
  for (let attempt = 1; ; attempt++) {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (response.ok) {
      const answer = (await response.json()) as { choices?: { message?: { content?: string | null } }[] }
      const content = answer.choices?.[0]?.message?.content
      if (typeof content === 'string' && content.trim() !== '') return JSON.parse(content) as unknown
      if (attempt < 4) continue
      throw new Error('GPT-6 Luna returned no content')
    }
    if ((response.status === 429 || response.status >= 500) && attempt < 5) {
      await wait(5000 * attempt)
      continue
    }
    throw new Error(`OpenRouter answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
  }
}
