/**
 * Doom Analysis lives at doomanalysis.com. The other hostnames bound to this Worker redirect there
 * permanently, keeping path and query, so links shared under the old address still land on the same page.
 * Plain-HTTP requests to doomanalysis.com are upgraded to HTTPS the same way.
 * Any other host (workers.dev production and preview URLs, local dev) is served as is, so previews keep working.
 *
 * The pages of the forecast that Century replaced (tag v0.4) and of version 0.3 are gone. Their addresses redirect to
 * the page that now answers the same question.
 */
export const canonicalHost = 'doomanalysis.com'

export const legacyHosts: ReadonlySet<string> = new Set(['www.doomanalysis.com', 'doom.charlesazam.com'])

type Env = {
  ASSETS: { fetch: (request: Request) => Promise<Response> }
}

/** Where each retired page went, by its first word. Whatever stands under it goes to the same place. */
const retired: Record<string, string> = {
  'country-futures': '/today/',
  regions: '/today/',
  holders: '/today/',
  methodology: '/method/',
  climate: '/planet/emissions/',
  compute: '/industries/semiconductors/',
  robots: '/technologies/robotics/',
  energy: '/industries/energy/',
  materials: '/industries/critical-minerals/',
  war: '/societies/conflict/',
  events: '/',
  domains: '/',
  superintelligence: '/',
  factors: '/',
  learn: '/',
  ai: '/',
  nature: '/',
  pandemics: '/',
}
/** Where the cause pages of version 0.3 went. The others lead to the front page. */
const causes: Record<string, string> = { climate: '/planet/emissions/', resources: '/industries/energy/', war: '/societies/conflict/', civil: '/societies/conflict/' }

/** The destination of a retired address, or undefined for a current page. Every destination is a current page, so nobody is redirected twice. */
export function movedPath({ path }: { path: string }): string | undefined {
  const [first, second, third] = path.split('/').filter((part) => part !== '')
  if (first === 'technologies' && second === 'robotics') {
    if (third === 'companies') return '/technologies/robotics/#companies'
    if (third === 'topics' || third === 'timeline' || third === 'data') return '/technologies/robotics/#capabilities'
  }
  if (first === 'century' && second === 'method') return '/method/'
  // The histories written of the futures of an earlier engine, gone on 26 December 2026.
  if (first === 'century' && (second === 'books' || (second === 'future' && third !== undefined && !third.endsWith('.json')))) return '/century/'
  if (first === 'century' && second === 'film' && third !== undefined && /^\d+$/.test(third)) return '/century/film/'
  // The list of countries joined the world map on 30 December 2026. Each country keeps its page.
  if (first === 'countries' && second === undefined) return '/today/'
  if (first === 'causes') return Object.hasOwn(causes, second ?? '') ? causes[second] : '/'
  return first !== undefined && Object.hasOwn(retired, first) ? retired[first] : undefined
}

/** The birth that a link to a life carries, for the pages of the century: the year and the code of the country. */
export function birthIn({ url }: { url: URL }): { born: number; iso3: string } | undefined {
  const born = Number(url.searchParams.get('born')), iso3 = url.searchParams.get('in') ?? ''
  return /^\/century\/(you\/?|future\/\d+\/?)?$/.test(url.pathname) && Number.isInteger(born) && born >= 1930 && born <= 2060 && /^[A-Z]{3}$/.test(iso3) ? { born: born, iso3: iso3 } : undefined
}
/** The title of a link to a life, or to two or three that stand side by side in one future: "Born in 1955 and 1981 in Nigeria, future 887". `names` holds the name of each country by its code. */
export function lifeTitle({ url, names }: { url: URL; names: Record<string, string> }): string | undefined {
  const birth = birthIn({ url: url }), future = Number(url.searchParams.get('future'))
  if (birth === undefined || names[birth.iso3] === undefined) return undefined
  const others = url.searchParams.getAll('with').slice(0, 2).flatMap((text) => { const [, born, iso3] = /^(\d{4})\.([A-Z]{3})\./.exec(text) ?? []; return born !== undefined && names[iso3] !== undefined ? [{ born: Number(born), iso3: iso3 }] : [] })
  if (others.length === 0) return `Born in ${birth.born} in ${names[birth.iso3]}: a life in the 21st century`
  const all = [birth, ...others].sort((a, b) => a.born - b.born), list = (texts: string[]): string => `${texts.slice(0, -1).join(', ')} and ${texts[texts.length - 1]}`
  const lives = all.every(({ iso3 }) => iso3 === birth.iso3) ? `${list(all.map(({ born }) => String(born)))} in ${names[birth.iso3]}` : list(all.map(({ born, iso3 }) => `${born} in ${names[iso3]}`))
  return `Born in ${lives}${Number.isInteger(future) && future > 0 ? `, future ${future.toLocaleString('en-US')}` : ''}`
}
/** The page of a life under its own title, so that the preview of a shared link says whose life it is. */
export const titled = ({ html, title }: { html: string; title: string }): string =>
  html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`).replace(/(<meta property="og:title" content=")[^"]*"/, `$1${title}"`)

export function canonicalUrl({ url }: { url: URL }): URL | undefined {
  const insecureCanonical = url.hostname === canonicalHost && url.protocol === 'http:'
  if (!legacyHosts.has(url.hostname) && !insecureCanonical) return undefined
  const target = new URL(url.toString())
  target.protocol = 'https:'
  target.hostname = canonicalHost
  target.port = ''
  return target
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const target = canonicalUrl({ url: url })
    const moved = movedPath({ path: (target ?? url).pathname })
    if (moved !== undefined) return Response.redirect(new URL(moved, target ?? url).toString(), 301)
    if (target !== undefined) return Response.redirect(target.toString(), 301)
    const birth = birthIn({ url: url }), page = await env.ASSETS.fetch(request)
    if (birth === undefined || request.method !== 'GET' || page.status !== 200) return page
    const list = await env.ASSETS.fetch(new Request(new URL('/century/names.json', url)))
    if (!list.ok) return page
    const title = lifeTitle({ url: url, names: (await list.json()) as Record<string, string> })
    if (title === undefined) return page
    const headers = new Headers(page.headers)
    headers.delete('content-length')
    headers.delete('etag')
    return new Response(titled({ html: await page.text(), title: title }), { status: 200, headers: headers })
  },
}
