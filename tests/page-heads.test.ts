import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { AstroIntegration } from 'astro'
import { pictureOf, pictures, pictureSize } from '../src/data/share.ts'
import { pageHeads } from '../src/integrations/page-heads.ts'
import { futurePages, sections } from '../src/model/site-navigation.ts'
import worker, { canonicalHost } from '../worker/index.ts'

const site = `https://${canonicalHost}`
const root = resolve(import.meta.dirname, '..')

type Mock = { file: string; pathname: string; title: string; description: string; canonical?: string; picture?: string; noindex?: boolean }

const html = ({ pathname, title, description, canonical, picture, noindex }: Mock): string =>
  `<!doctype html><html><head><title>${title}</title><meta name="description" content="${description}">` +
  (noindex === true ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical ?? `${site}/${pathname}`}"><meta property="og:url" content="${site}/${pathname}">`) +
  `<meta property="og:image" content="${site}${picture ?? '/share/site.png'}"></head><body><title>A drawing</title></body></html>`

/** Writes a mock build, runs what the site runs after a build, and gives back the sitemap. */
async function afterBuild({ pages }: { pages: Mock[] }): Promise<string> {
  const folder = mkdtempSync(join(tmpdir(), 'doom-heads-'))
  const write = (file: string, content: string): void => {
    mkdirSync(dirname(join(folder, file)), { recursive: true })
    writeFileSync(join(folder, file), content)
  }
  write('share/site.png', 'picture')
  write('atlas/FRA.json', '{}')
  for (const page of pages) write(page.file, html(page))
  type Done = NonNullable<AstroIntegration['hooks']['astro:build:done']>
  const options = { dir: pathToFileURL(`${folder}/`), pages: pages.map(({ pathname }) => ({ pathname: pathname })), logger: { info: () => undefined } }
  const done = pageHeads({ site: site }).hooks['astro:build:done'] as Done
  const run = async (): Promise<string> => {
    await done(options as unknown as Parameters<Done>[0])
    return readFileSync(join(folder, 'sitemap.xml'), 'utf8')
  }
  return run().finally(() => rmSync(folder, { recursive: true }))
}

test('After a build the sitemap lists every page once, without data files or the 404 page, and faulty heads stop it', async () => {
  const good: Mock[] = [
    { file: 'world/index.html', pathname: 'world/', title: 'World', description: 'Compare countries.' },
    { file: 'index.html', pathname: '', title: 'Doom Analysis', description: 'The chance of doom.' },
    // 159 characters once the entities are read.
    { file: 'industries/oil/index.html', pathname: 'industries/oil/', title: 'Oil &amp; gas', description: `Oil &#38; gas ${'x'.repeat(149)}` },
    { file: '404.html', pathname: '404/', title: 'Not found', description: 'The chance of doom.', noindex: true },
  ]
  assert.equal(
    await afterBuild({ pages: good }),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc></url>
  <url><loc>${site}/industries/oil/</loc></url>
  <url><loc>${site}/world/</loc></url>
</urlset>
`,
  )

  const bad: Mock[] = [
    ...good,
    { file: 'energy/index.html', pathname: 'energy/', title: 'World', description: 'Compare countries.' },
    { file: 'war/index.html', pathname: 'war/', title: '', description: 'x'.repeat(160), canonical: `${site}/energy/`, picture: '/share/none.png' },
  ]
  await assert.rejects(afterBuild({ pages: bad }), (error: Error) => {
    assert.deepEqual(error.message.split('\n').slice(1), [
      '/world/: same title as /energy/: World',
      '/world/: same description as /energy/',
      '/energy/: same title as /world/: World',
      '/energy/: same description as /world/',
      '/war/: no title',
      '/war/: description of 160 characters, at most 159',
      `/war/: canonical address ${site}/energy/, expected ${site}/war/`,
      `${site}/share/none.png was not built`,
    ])
    return true
  })
})

test('Every page has a picture of the announced size, light enough for every network, with an alt text', () => {
  const shown = (path: string): string => (Object.entries(pictures).find(([, picture]) => picture === pictureOf({ path: path })) ?? ['none'])[0]
  assert.deepEqual(sections.map((section) => [section.href, shown(section.href)]), [['/', 'site'], ['/countries/', 'century'], ['/today/', 'world'], ['/method/', 'site']])
  for (const page of futurePages) assert.equal(shown(page.href), 'century', page.href)
  assert.deepEqual(['/countries/france/', '/century/future/887/', '/industries/steel/', '/technologies/robotics/', '/world/', '/economy/profile/', '/planet/water/', '/societies/divides/fra/', '/404'].map(shown), ['century', 'century', 'industries', 'industries', 'world', 'world', 'world', 'world', 'site'])
  // Each is a file of its own, and each is the picture of some page.
  assert.deepEqual(Object.keys(pictures).sort(), ['century', 'industries', 'site', 'world'])
  assert.deepEqual(readdirSync(join(root, 'public', 'share')).sort(), Object.values(pictures).map((picture) => picture.path.replace('/share/', '')).sort())
  for (const { path, alt } of Object.values(pictures)) {
    const file = readFileSync(join(root, 'public', path))
    assert.equal(file.toString('latin1', 1, 4), 'PNG', path)
    assert.deepEqual({ width: file.readUInt32BE(16), height: file.readUInt32BE(20) }, pictureSize, path)
    assert.ok(file.length < 300_000, `${path} weighs ${file.length} bytes`)
    assert.ok(alt.length > 40 && alt.length <= 200, `${path}: alt text of ${alt.length} characters`)
  }
})

test('robots.txt lets every page be read and points to the sitemap, which the Worker serves', async () => {
  const lines = readFileSync(join(root, 'public', 'robots.txt'), 'utf8').trim().split('\n')
  assert.deepEqual(lines, ['User-agent: *', 'Disallow:', '', `Sitemap: ${site}/sitemap.xml`])
  const env = { ASSETS: { fetch: async () => new Response('asset') } }
  for (const path of ['/robots.txt', '/sitemap.xml', ...Object.values(pictures).map((picture) => picture.path)]) {
    assert.equal((await worker.fetch(new Request(site + path), env)).status, 200, path)
  }
})
