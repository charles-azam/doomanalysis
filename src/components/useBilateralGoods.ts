import { useEffect, useState } from 'react'
import { bilateralGoods, type ProductAccount } from '../model/economy.ts'
import type { Purchases } from '../model/trade-products.ts'
export type Pair = { rows: ProductAccount[]; imports: Purchases; foreign: Purchases }
export function useBilateralGoods({ home, peer }: { home: string; peer: string }) {
  const [pair, setPair] = useState<{ home: string; peer: string; data: Pair | null }>()
  useEffect(() => {
    if (!peer) return
    const controller = new AbortController()
    Promise.all(
      [home, peer].map(async (id) => {
        const response = await fetch('/atlas/products/' + id + '.json', { signal: controller.signal })
        if (!response.ok) throw Error('Missing product data')
        return (await response.json()) as Purchases | null
      }),
    )
      .then(([imports, foreign]) => {
        if (controller.signal.aborted) return
        setPair({
          home,
          peer,
          data:
            imports && foreign
              ? { imports, foreign, rows: bilateralGoods({ country: home, partner: peer, imports, foreign }) }
              : null,
        })
      })
      .catch(() => {
        if (!controller.signal.aborted) setPair({ home, peer, data: null })
      })
    return () => controller.abort()
  }, [home, peer])

  return pair?.home === home && pair.peer === peer ? pair.data : undefined
}
