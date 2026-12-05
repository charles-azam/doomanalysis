import type { Chain } from '../model/chain.ts'
import { chainOrder } from './chain-meta.ts'

/** Every chain file, in the order of the site. Read through Vite, so only pages import this module. */
const files = import.meta.glob<Chain>('./chains/*.json', { eager: true, import: 'default' })
export const chains: Chain[] = chainOrder.flatMap((id) => (files[`./chains/${id}.json`] === undefined ? [] : [files[`./chains/${id}.json`]]))
export const chainOf = (id: string): Chain | undefined => chains.find((chain) => chain.id === id)
