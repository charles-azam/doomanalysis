// The arrow into a stage means it needs this input, process or service.
// A producer illustrates a role. It does not imply a purchase from the previous firm.
export type Stage = [
  label: string,
  example: string,
  transformation: string,
  mechanism: string,
  constraint: string,
  sources: string,
  relatedIndustry?: string,
]
export type Route = {
  id: string
  name: string
  title: string
  // Main stages are numbered from one, in production order.
  focus: number
  figures: string
  steps: Stage[]
  // Each branch ends at its numbered main stage, except a co-product leaving it.
  branches?: [column: number, position: 'above' | 'below' | 'out', ...stages: Stage[]][]
}
export type ProcessNode = {
  column: number
  row: number
  from: number[]
  step: Stage
  figure?: string
}
export function productionGraph({ route }: { route: Route }) {
  const figures = route.figures.split(' ')
  const nodes: ProcessNode[] = route.steps.map((step, i) => ({
    column: i + 1,
    row: 2,
    from: i ? [i - 1] : [],
    step,
    figure: figures[i],
  }))
  for (const [at, side, ...steps] of route.branches ?? []) {
    const start = nodes.length
    const output = side === 'out'
    steps.forEach((step, i) => {
      nodes.push({
        column: output ? at + i : at - steps.length + 1 + i,
        row: side === 'above' ? 1 : 3,
        from: i ? [start + i - 1] : output ? [at - 1] : [],
        step,
      })
    })
    if (!output) nodes[at - 1].from.push(nodes.length - 1)
  }
  return nodes
}

export function citedText({ text }: { text: string }) {
  return text.split(/\[([^\[\]]+)\]/g).map((part, i) => {
    const [label, source] = i % 2 ? part.split('|') : [part]
    return { text: label, source }
  })
}
