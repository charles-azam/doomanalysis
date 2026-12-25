import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.ts'

test('the Worker serves doomanalysis.com over HTTPS, redirects legacy hosts to it and old addresses to their new page', async () => {
  const served: string[] = []
  const env = {
    ASSETS: {
      fetch: async (request: Request): Promise<Response> => {
        served.push(request.url)
        return new Response('asset', { status: 200 })
      },
    },
  }

  const cases = [
    { url: 'https://doomanalysis.com/war/?future=12', status: 200, location: null },
    { url: 'https://www.doomanalysis.com/war/?future=12', status: 301, location: 'https://doomanalysis.com/war/?future=12' },
    { url: 'https://doom.charlesazam.com/world/', status: 301, location: 'https://doomanalysis.com/world/' },
    { url: 'http://doom.charlesazam.com/', status: 301, location: 'https://doomanalysis.com/' },
    { url: 'http://doomanalysis.com/method/?x=1', status: 301, location: 'https://doomanalysis.com/method/?x=1' },
    { url: 'https://doom.azamcharles0.workers.dev/method/', status: 200, location: null },
    { url: 'https://my-branch-doom.azamcharles0.workers.dev/', status: 200, location: null },
    { url: 'http://localhost:8787/', status: 200, location: null },
    // Addresses of version 0.3.
    { url: 'https://doomanalysis.com/methodology/', status: 301, location: 'https://doomanalysis.com/method/' },
    { url: 'https://doomanalysis.com/methodology', status: 301, location: 'https://doomanalysis.com/method/' },
    { url: 'https://doomanalysis.com/superintelligence/', status: 301, location: 'https://doomanalysis.com/ai/' },
    { url: 'https://doomanalysis.com/factors/', status: 301, location: 'https://doomanalysis.com/domains/' },
    { url: 'https://doomanalysis.com/learn/amoc/', status: 301, location: 'https://doomanalysis.com/domains/' },
    { url: 'https://doomanalysis.com/causes/disease/', status: 301, location: 'https://doomanalysis.com/pandemics/' },
    { url: 'https://doomanalysis.com/causes/civil/', status: 301, location: 'https://doomanalysis.com/war/' },
    { url: 'https://doomanalysis.com/causes/unknown/', status: 301, location: 'https://doomanalysis.com/domains/' },
    { url: 'https://doomanalysis.com/countries/france/?scenario=si', status: 302, location: 'https://doomanalysis.com/world/' },
    { url: 'https://doomanalysis.com/regions/europe-west/', status: 302, location: 'https://doomanalysis.com/world/' },
    { url: 'https://doom.charlesazam.com/factors/', status: 301, location: 'https://doomanalysis.com/domains/' },
    { url: 'http://www.doomanalysis.com/countries/', status: 302, location: 'https://doomanalysis.com/world/' },
    { url: 'http://localhost:8787/methodology/', status: 301, location: 'http://localhost:8787/method/' },
  ]

  for (const item of cases) {
    const response = await worker.fetch(new Request(item.url), env)
    assert.equal(response.status, item.status, item.url)
    assert.equal(response.headers.get('location'), item.location, item.url)
  }

  assert.deepEqual(served, ['https://doomanalysis.com/war/?future=12', 'https://doom.azamcharles0.workers.dev/method/', 'https://my-branch-doom.azamcharles0.workers.dev/', 'http://localhost:8787/'])
})

test('retired robotics pages redirect to the single page and both exports stay available', async () => {
  const root = 'https://doomanalysis.com/technologies/robotics/'
  const env = { ASSETS: { fetch: async () => new Response('asset') } }
  for (const route of ['', 'notes.md', 'data.json']) {
    assert.equal((await worker.fetch(new Request(root + route), env)).status, 200)
  }
  for (const route of ['topics/', 'topics/actuators/', 'data/', 'timeline', 'companies/unitree/']) {
    const response = await worker.fetch(new Request(root + route), env)
    assert.equal(response.status, 301)
    assert.equal(response.headers.get('location'), root + (route.startsWith('companies/') ? '#companies' : '#capabilities'))
  }
})

test('a link to a life carries its birth in the title, and any other page is served as it is', async () => {
  const page = '<title>Your life in the 21st century · Doom Analysis</title><meta property="og:title" content="Your life in the 21st century · Doom Analysis"/><p>text</p>'
  const env = { ASSETS: { fetch: async (request: Request): Promise<Response> => (request.url.endsWith('/century/names.json') ? Response.json({ USA: 'the United States' }) : new Response(page, { headers: { etag: 'x', 'content-type': 'text/html' } })) } }
  const served = async (path: string): Promise<string> => (await worker.fetch(new Request(`https://doomanalysis.com${path}`), env)).text()
  const life = await served('/century/you/?born=1996&in=USA&future=887')
  assert.equal(life.match(/Born in 1996 in the United States: a life in the 21st century/g)?.length, 2)
  assert.ok(life.endsWith('<p>text</p>'))
  for (const path of ['/century/you/', '/century/you/?born=1996', '/century/you/?born=1829&in=USA', '/century/you/?born=1996&in=XYZ', '/century/you/?born=1996&in=<b>', '/world/?born=1996&in=USA']) assert.equal(await served(path), page, path)
})
