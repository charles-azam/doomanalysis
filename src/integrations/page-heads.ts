import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { AstroIntegration } from 'astro'

/** What the head of a built page tells search engines and social networks. */
export type Head = { path: string; title: string; description: string; canonical: string; address: string; picture: string; indexed: boolean }

/** Search results cut a longer description. */
export const longestDescription = 159

const marks: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"' }
const decoded = ({ html }: { html: string }): string =>
  html.replace(/&(?:#(\d+)|(amp|lt|gt|quot));/g, (_, code?: string, name?: string) => (code === undefined ? marks[name ?? ''] : String.fromCodePoint(Number(code))))

export function readHead({ path, html }: { path: string; html: string }): Head {
  const head = html.slice(0, html.indexOf('</head>'))
  const found = (pattern: RegExp): string => decoded({ html: pattern.exec(head)?.[1] ?? '' }).trim()
  return {
    path: path,
    title: found(/<title>([^<]*)<\/title>/),
    description: found(/<meta name="description" content="([^"]*)"/),
    canonical: found(/<link rel="canonical" href="([^"]*)"/),
    address: found(/<meta property="og:url" content="([^"]*)"/),
    picture: found(/<meta property="og:image" content="([^"]*)"/),
    indexed: !/<meta name="robots" content="[^"]*noindex/.test(head),
  }
}

/** Everything wrong with the heads of the pages that search engines may list, one line each. */
export function headFaults({ heads, site }: { heads: Head[]; site: string }): string[] {
  const listed = heads.filter((head) => head.indexed)
  return listed.flatMap((head) => {
    const twin = (key: 'title' | 'description'): Head | undefined => listed.find((other) => other.path !== head.path && other[key] === head[key])
    const expected = new URL(head.path, site).href
    const faults = [
      head.title === '' && 'no title',
      head.title !== '' && twin('title') && `same title as ${twin('title')?.path}: ${head.title}`,
      head.description === '' && 'no description',
      head.description.length > longestDescription && `description of ${head.description.length} characters, at most ${longestDescription}`,
      head.description !== '' && twin('description') && `same description as ${twin('description')?.path}`,
      head.canonical !== expected && `canonical address ${head.canonical || 'missing'}, expected ${expected}`,
      head.address !== expected && `og:url ${head.address || 'missing'}, expected ${expected}`,
      head.picture === '' && 'no og:image',
    ]
    return faults.flatMap((fault) => (fault ? [`${head.path}: ${fault}`] : []))
  })
}

export function sitemap({ heads }: { heads: Head[] }): string {
  const addresses = heads.flatMap((head) => (head.indexed ? [head.canonical] : [])).sort()
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...addresses.map((address) => `  <url><loc>${address.replaceAll('&', '&amp;')}</loc></url>`), '</urlset>', ''].join('\n')
}

/**
 * After each build: reads the head of every page that was built, stops on a missing or repeated title, a description
 * that is missing, repeated or too long, a wrong address or a missing picture, then writes sitemap.xml.
 * Data endpoints are not pages, and the 404 page asks not to be indexed, so neither is listed.
 */
export function pageHeads({ site }: { site: string }): AstroIntegration {
  return {
    name: 'page-heads',
    hooks: {
      'astro:build:done': ({ dir, pages, logger }) => {
        const heads = pages.map(({ pathname }) => {
          const folder = new URL(`${pathname}index.html`, dir)
          const file = existsSync(folder) ? folder : new URL(`${pathname.replace(/\/$/, '')}.html`, dir)
          return readHead({ path: `/${pathname}`, html: readFileSync(file, 'utf8') })
        })
        const lost = [...new Set(heads.map((head) => head.picture))].filter((picture) => picture !== '' && !existsSync(new URL(`.${new URL(picture).pathname}`, dir)))
        const faults = [...headFaults({ heads: heads, site: site }), ...lost.map((picture) => `${picture} was not built`)]
        if (faults.length > 0) throw new Error(`Page heads to correct:\n${faults.join('\n')}`)
        writeFileSync(new URL('sitemap.xml', dir), sitemap({ heads: heads }))
        logger.info(`sitemap.xml lists ${heads.filter((head) => head.indexed).length} pages`)
      },
    },
  }
}
