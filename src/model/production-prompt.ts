interface Context {
  path: string
  step: string
  route: string
  stage: string
  change: string
  mechanism: string
  constraint: string
  sources: string[]
  related: string[]
}

// Only the public diagram and its sources. Never include a visitor’s search or country selection.
export function productionPrompt({
  path,
  step,
  route,
  stage,
  change,
  mechanism,
  constraint,
  sources,
  related,
}: Context): string {
  const url = new URL('https://doomanalysis.com')
  url.pathname = path.split(/[?#]/)[0]
  url.hash = step
  return [
    `Explain the role of this stage in “${route}”. What other ways are there to achieve the same result? Compare inputs, cost drivers and limits at industrial scale. Identify who does what. Distinguish documented supplier relationships from examples. Check claims against primary sources and cite them.`,
    `${stage}\n${change}\n${mechanism}\nOne constraint — ${constraint}`,
    related.length ? 'Other diagrams in this section — ' + related.join(', ') : '',
    [url.href, ...new Set(sources)].join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
}
