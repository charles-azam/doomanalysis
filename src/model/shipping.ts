export const routeStudy = 'https://zenodo.org/records/19663059'
export const portSource = 'https://www.arcgis.com/home/item.html?id=acc668d199d1472abaaf2467133d4ca4'
export const countSource = 'https://www.arcgis.com/home/item.html?id=3da2b9ca97684916b75c4013f95d18ab'
export type Site = { name: string; point: [number, number] }
export type Port = Site & {
  page: string
  id: string
  calls: number
  goods: string[]
  previous: string[]
  next: string[]
}
export type Passage = Site & { annual: number[]; page: string }
export type Exposure = { total: number; sea: number; via: Record<string, number> }
export type Shipping = {
  ports: Record<string, Port>
  passages: Record<string, Passage>
  countries: Record<string, string[]>
  imports: Record<string, Exposure>
  exports: Record<string, Exposure>
}
export function dependency({ exposure, passage }: { exposure?: Exposure; passage: string }) {
  const value = exposure?.via[passage]
  if (!exposure?.sea || value == null || value < 0 || value > exposure.sea) return
  return { value, share: (100 * value) / exposure.sea, all: (100 * value) / exposure.total }
}
