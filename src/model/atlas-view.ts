export type Camera = { x: number; y: number; k: number }
export const overview = { x: 0, y: 0, k: 1 }
export function bounded({ x, y, k }: Camera) {
  return { k, x: Math.min(0, Math.max(x, 832 * (1 - k))), y: Math.min(0, Math.max(y, 380 * (1 - k))) }
}
// Keep the geographic point under the pointer stationary, except at the map edges.
export function zoomAt({ view, ratio, x, y }: { view: Camera; ratio: number; x: number; y: number }) {
  const k = Math.min(16, Math.max(1, view.k * ratio))
  return bounded({ k, x: x - ((x - view.x) * k) / view.k, y: y - ((y - view.y) * k) / view.k })
}
