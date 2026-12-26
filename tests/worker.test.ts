import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { countryPath } from '../src/model/country-path.ts'
import { sectionAt } from '../src/model/site-navigation.ts'
import worker from '../worker/index.ts'

test('the Worker serves doomanalysis.com over HTTPS and redirects legacy hosts and retired addresses to the page itself', async () => {
  const served: string[] = []
  const env = {
    ASSETS: {
      fetch: async (request: Request): Promise<Response> => {
        served.push(request.url)
        return new Response('asset', { status: 200 })
      },
    },
  }

  const current = [
    'https://doomanalysis.com/today/?x=1',
    'https://doomanalysis.com/countries/',
    `https://doomanalysis.com${countryPath({ name: 'Côte d’Ivoire' })}`,
    'https://doomanalysis.com/industries/energy/',
    'https://doomanalysis.com/planet/energy/',
    'https://doomanalysis.com/century/',
    'https://doomanalysis.com/constructor/',
    'https://doom.azamcharles0.workers.dev/method/',
    'https://my-branch-doom.azamcharles0.workers.dev/',
    'http://localhost:8787/',
  ]
  for (const url of current) assert.equal((await worker.fetch(new Request(url), env)).status, 200, url)
  assert.deepEqual(served, current)

  const hosts = [
    { url: 'https://www.doomanalysis.com/world/?metric=x', location: 'https://doomanalysis.com/world/?metric=x' },
    { url: 'https://doom.charlesazam.com/world/', location: 'https://doomanalysis.com/world/' },
    { url: 'http://doom.charlesazam.com/', location: 'https://doomanalysis.com/' },
    { url: 'http://doomanalysis.com/method/?x=1', location: 'https://doomanalysis.com/method/?x=1' },
    { url: 'http://www.doomanalysis.com/countries/', location: 'https://doomanalysis.com/countries/' },
    // A retired address on a legacy host takes one redirect, not two.
    { url: 'https://doom.charlesazam.com/factors/', location: 'https://doomanalysis.com/' },
    { url: 'http://www.doomanalysis.com/war/?future=12', location: 'https://doomanalysis.com/societies/conflict/' },
    { url: 'http://localhost:8787/methodology/', location: 'http://localhost:8787/method/' },
  ]
  const moves: Record<string, string[]> = {
    '/': ['/events/', '/domains/', '/superintelligence/', '/factors/', '/factors/energy/', '/learn/amoc/', '/ai/', '/causes/ai/', '/nature/', '/causes/natural/', '/pandemics/', '/causes/disease/', '/causes/unknown/', '/causes/', '/causes/constructor/'],
    '/countries/': ['/country-futures/', '/country-futures/?country=FRA', '/regions/europe-west/', '/regions/'],
    '/today/': ['/holders/'],
    '/method/': ['/methodology/', '/methodology', '/century/method/', '/century/method'],
    '/planet/emissions/': ['/climate/', '/causes/climate/'],
    '/industries/semiconductors/': ['/compute/'],
    '/technologies/robotics/': ['/robots/'],
    '/industries/energy/': ['/energy/', '/causes/resources/'],
    '/industries/critical-minerals/': ['/materials/'],
    '/societies/conflict/': ['/war/', '/war/?future=12', '/causes/war/', '/causes/civil/'],
  }
  const retired = Object.entries(moves).flatMap(([to, from]) => from.map((path) => ({ url: `https://doomanalysis.com${path}`, location: `https://doomanalysis.com${to}` })))
  for (const { url, location } of [...hosts, ...retired]) {
    const response = await worker.fetch(new Request(url), env)
    assert.deepEqual([response.status, response.headers.get('location')], [301, location], url)
    assert.equal((await worker.fetch(new Request(location), env)).status, 200, `${location} is a page`)
  }
  // Every destination is one of the site's own pages.
  for (const path of Object.keys(moves)) assert.ok(sectionAt({ path: path }) !== undefined, path)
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

test('files are served without running the Worker, and every page and retired address still reaches it', () => {
  const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, '')) as { assets: { run_worker_first: string[] } }
  const rules = config.assets.run_worker_first
  // Cloudflare's rule: a star stands for any text, slashes included, and an exception wins over any other pattern.
  const matches = ({ rule, path }: { rule: string; path: string }): boolean => new RegExp(`^${rule.split('*').map((text) => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`).test(path)
  const runs = (path: string): boolean => rules.some((rule) => !rule.startsWith('!') && matches({ rule: rule, path: path })) && !rules.some((rule) => rule.startsWith('!') && matches({ rule: rule.slice(1), path: path }))

  const files = readdirSync('public', { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => `${entry.parentPath}/${entry.name}`.replace(/^public/, ''))
  assert.ok(files.length > 0)
  assert.deepEqual(files.filter(runs), [])
  for (const path of ['/_astro/index.DLkBFFtG.js', '/_astro/energy.CiRfYswt.css', '/century/engine.json', '/century/front/12.json', '/sitemap.xml']) assert.equal(runs(path), false, path)
  for (const path of ['/', '/economy/', '/countries/france/', '/century/', '/century/you/', '/century/books/', '/century/future/12/', '/war/', '/factors/energy/', '/methodology', '/technologies/robotics/data/', '/nowhere/']) assert.equal(runs(path), true, path)
})
