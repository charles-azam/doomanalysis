import { parseFragment } from 'parse5'

/**
 * Turns the HTML of a Wikipedia article into the plain text a reader sees, one block per line.
 * A table row becomes one line with its cells joined by " | ", so a figure in a table can be quoted
 * word for word like a sentence. Reference marks, edit links, navigation boxes and the sections that
 * only list sources are left out. The same function writes the research cache and checks the quotes,
 * so a quote copied from the cache is always found again.
 */

type HtmlNode = { nodeName: string; value?: string; attrs?: { name: string; value: string }[]; childNodes?: HtmlNode[] }

const skippedTags = new Set(['style', 'script', 'link', 'meta', 'noscript', 'math', 'img', 'audio', 'video', 'map'])
const skippedClasses = [
  'reference',
  'mw-editsection',
  'navbox',
  'reflist',
  'mw-references-wrap',
  'references',
  'noprint',
  'hatnote',
  'metadata',
  'ambox',
  'sidebar',
  'sistersitebox',
  'shortdescription',
  'portalbox',
  'mw-empty-elt',
  'mwe-math-element',
  'navigation-not-searchable',
  'toc',
  'authority-control',
  'catlinks',
]
const blockTags = new Set(['p', 'div', 'section', 'ul', 'ol', 'dl', 'dd', 'dt', 'table', 'tbody', 'thead', 'tfoot', 'caption', 'blockquote', 'figure', 'figcaption', 'br', 'hr', 'pre'])
const sourceSections = new Set(['references', 'notes', 'external links', 'see also', 'further reading', 'bibliography', 'citations', 'sources', 'footnotes', 'works cited', 'notes and references', 'explanatory notes'])

const classesOf = ({ node }: { node: HtmlNode }): string[] => (node.attrs?.find((attr) => attr.name === 'class')?.value ?? '').split(/\s+/)

/** Collapses every run of white space, including non-breaking and thin spaces, to one plain space. */
export const squash = ({ text }: { text: string }): string => text.replace(/[\s     ]+/g, ' ').trim()

export function htmlToText({ html }: { html: string }): string {
  const lines: string[] = []
  let current = ''
  let skippingSection = false

  const flush = (): void => {
    const line = squash({ text: current })
    if (line !== '' && !skippingSection) lines.push(line)
    current = ''
  }

  const inline = ({ node }: { node: HtmlNode }): string => {
    if (node.nodeName === '#text') return node.value ?? ''
    if (skippedTags.has(node.nodeName)) return ''
    if (classesOf({ node: node }).some((name) => skippedClasses.includes(name))) return ''
    return (node.childNodes ?? []).map((child) => inline({ node: child })).join(node.nodeName === 'br' ? ' ' : '')
  }

  const walk = ({ node }: { node: HtmlNode }): void => {
    if (node.nodeName === '#text') {
      current += node.value ?? ''
      return
    }
    if (node.nodeName === '#comment' || skippedTags.has(node.nodeName)) return
    if (classesOf({ node: node }).some((name) => skippedClasses.includes(name))) return
    if (/^h[1-6]$/.test(node.nodeName)) {
      flush()
      const title = squash({ text: inline({ node: node }) })
      if (node.nodeName === 'h2') skippingSection = sourceSections.has(title.toLowerCase())
      if (!skippingSection) lines.push(`${'='.repeat(Number(node.nodeName[1]))} ${title} ${'='.repeat(Number(node.nodeName[1]))}`)
      return
    }
    if (node.nodeName === 'tr') {
      flush()
      const cells = (node.childNodes ?? []).filter((child) => child.nodeName === 'td' || child.nodeName === 'th').map((cell) => squash({ text: inline({ node: cell }) }))
      const row = cells.join(' | ')
      if (cells.some((cell) => cell !== '') && !skippingSection) lines.push(row)
      return
    }
    if (node.nodeName === 'li') {
      flush()
      current = '- '
      for (const child of node.childNodes ?? []) walk({ node: child })
      flush()
      return
    }
    const block = blockTags.has(node.nodeName)
    if (block) flush()
    for (const child of node.childNodes ?? []) walk({ node: child })
    if (block) flush()
  }

  walk({ node: parseFragment(html) as unknown as HtmlNode })
  flush()
  return lines.join('\n')
}
