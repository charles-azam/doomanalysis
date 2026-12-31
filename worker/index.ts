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
  // The pages of single lives, of single events, of the guesses and of the told histories, gone on 31 December 2026.
  if (first === 'century' && (second === '2000' || second === 'hinges')) return '/method/details/'
  if (first === 'century' && (second === undefined || ['you', 'film', 'books'].includes(second) || (second === 'future' && third !== undefined && !third.endsWith('.json')))) return '/century/focus/'
  // The list of countries joined the world map on 30 December 2026. Each country keeps its page.
  if (first === 'countries' && second === undefined) return '/today/'
  if (first === 'causes') return Object.hasOwn(causes, second ?? '') ? causes[second] : '/'
  return first !== undefined && Object.hasOwn(retired, first) ? retired[first] : undefined
}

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
    if (moved !== undefined) {
      // A link to one future still opens that future.
      const to = new URL(moved, target ?? url), future = url.searchParams.get('future') ?? ''
      if (moved === '/century/focus/' && /^\d+$/.test(future)) to.searchParams.set('future', future)
      return Response.redirect(to.toString(), 301)
    }
    return target === undefined ? env.ASSETS.fetch(request) : Response.redirect(target.toString(), 301)
  },
}
