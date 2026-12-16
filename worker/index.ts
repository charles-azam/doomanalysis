/**
 * Doom Analysis lives at doomanalysis.com. The other hostnames bound to this Worker redirect there
 * permanently, keeping path and query, so links shared under the old address still land on the same page.
 * Plain-HTTP requests to doomanalysis.com are upgraded to HTTPS the same way.
 * Any other host (workers.dev production and preview URLs, local dev) is served as is, so previews keep working.
 *
 * The pages of version 0.3 are gone. Their addresses redirect to the page that now answers the same question.
 */
export const canonicalHost = 'doomanalysis.com'

export const legacyHosts: ReadonlySet<string> = new Set(['www.doomanalysis.com', 'doom.charlesazam.com'])

type Env = {
  ASSETS: { fetch: (request: Request) => Promise<Response> }
}

/** Where each cause page of version 0.3 went. */
const causePages: Record<string, string> = {
  climate: '/climate/',
  resources: '/energy/',
  war: '/war/',
  civil: '/war/',
  disease: '/pandemics/',
  ai: '/ai/',
  natural: '/nature/',
}

/**
 * The destination of a retired address, or undefined for a current page.
 * `permanent` is false for countries and regions: they come back, so nobody should remember the detour.
 */
export function movedPath({ path }: { path: string }): { path: string; permanent: boolean } | undefined {
  const parts = path.split('/').filter((part) => part !== '')
  const [first, second, third] = parts
  if (first === 'technologies' && second === 'robotics') {
    if (third === 'companies') return { path: '/technologies/robotics/#companies', permanent: true }
    if (third === 'topics' || third === 'timeline' || third === 'data') {
      return { path: '/technologies/robotics/#capabilities', permanent: true }
    }
  }
  if (first === 'methodology') return { path: '/method/', permanent: true }
  if (first === 'superintelligence') return { path: '/ai/', permanent: true }
  if (first === 'factors' || first === 'learn') return { path: '/domains/', permanent: true }
  if (first === 'causes') return { path: (second === undefined ? undefined : causePages[second]) ?? '/domains/', permanent: true }
  if (first === 'countries' || first === 'regions') return { path: '/world/', permanent: false }
  return undefined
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
    if (moved !== undefined) return Response.redirect(new URL(moved.path, target ?? url).toString(), moved.permanent ? 301 : 302)
    if (target !== undefined) return Response.redirect(target.toString(), 301)
    return env.ASSETS.fetch(request)
  },
}
