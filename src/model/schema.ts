import type { Chain } from './chain.ts'

/**
 * Where each node of a chain goes when it is drawn: one column per level below the top, the top on the left.
 * A node sits in the column of its longest way down from the top, and near the middle of the nodes that need it.
 */
export type SchemaBox = { id: string; x: number; y: number; depth: number }
export type Schema = { boxes: SchemaBox[]; edges: { from: string; to: string; path: string }[]; width: number; height: number; box: { width: number; height: number } }

export function layout({ chain, order }: { chain: Chain; order: string[] }): Schema {
  const box = { width: 212, height: 92 }
  const gap = { x: 64, y: 12 }
  const byId = new Map(chain.nodes.map((node) => [node.id, node]))
  const depth = new Map<string, number>()
  const walk = (id: string, level: number, path: string[]): void => {
    if (path.includes(id) || (depth.get(id) ?? -1) >= level) return
    depth.set(id, level)
    for (const need of byId.get(id)?.needs ?? []) walk(need, level + 1, [...path, id])
  }
  walk(chain.top, 0, [])
  const columns: string[][] = []
  for (const node of chain.nodes) {
    const level = depth.get(node.id) ?? 0
    columns[level] = [...(columns[level] ?? []), node.id]
  }
  const rank = new Map(order.map((id, index) => [id, index]))
  const row = new Map<string, number>()
  columns.forEach((ids, level) => {
    const parentRow = (id: string): number => {
      const rows = chain.nodes.filter((node) => node.needs.includes(id) && (depth.get(node.id) ?? 0) < level).map((node) => row.get(node.id) ?? 0)
      return rows.length === 0 ? 0 : rows.reduce((a, b) => a + b, 0) / rows.length
    }
    ids.sort((a, b) => parentRow(a) - parentRow(b) || (rank.get(a) ?? 0) - (rank.get(b) ?? 0))
    ids.forEach((id, index) => row.set(id, index))
  })
  const tallest = Math.max(...columns.map((ids) => ids.length))
  const height = tallest * (box.height + gap.y) - gap.y
  const boxes = columns.flatMap((ids, level) => {
    const offset = (height - (ids.length * (box.height + gap.y) - gap.y)) / 2
    return ids.map((id, index): SchemaBox => ({ id: id, x: level * (box.width + gap.x), y: offset + index * (box.height + gap.y), depth: level }))
  })
  const at = new Map(boxes.map((entry) => [entry.id, entry]))
  const edges = chain.nodes.flatMap((node) =>
    node.needs.flatMap((need) => {
      const from = at.get(node.id)
      const to = at.get(need)
      if (from === undefined || to === undefined) return []
      const x1 = from.x + box.width
      const y1 = from.y + box.height / 2
      const x2 = to.x
      const y2 = to.y + box.height / 2
      const bend = Math.max(24, (x2 - x1) / 2)
      return [{ from: node.id, to: need, path: `M${x1},${y1} C${x1 + bend},${y1} ${x2 - bend},${y2} ${x2},${y2}` }]
    }),
  )
  return { boxes: boxes, edges: edges, width: columns.length * (box.width + gap.x) - gap.x, height: height, box: box }
}
