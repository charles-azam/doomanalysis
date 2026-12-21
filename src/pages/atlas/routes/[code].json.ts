import { routeFiles } from '../../../data/atlas/product-routes.ts'
export function getStaticPaths() {
  return Array.from(routeFiles(), ([code, blocks]) => ({ params: { code }, props: { blocks } }))
}
export function GET({ props }: { props: { blocks: string[] } }) {
  return new Response('{' + props.blocks.join(',') + '}', { headers: { 'Content-Type': 'application/json' } })
}
