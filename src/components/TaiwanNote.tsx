import { taiwan, taiwanEntry } from '../model/trade-products.ts'

/** Names the BACI entry behind Taiwan’s product figures wherever Taiwan is one side of the trade. */
export function TaiwanNote({ ids }: { ids: string[] }) {
  if (!ids.includes(taiwan)) return null
  return (
    <p className="sub">
      Taiwan here is BACI code 490, “Other Asia, nes” ·{' '}
      <a
        href={taiwanEntry}
        title="UN Comtrade classifies Taiwan under code 490. Trade of unspecified Asian territories could also fall there."
      >
        UN Comtrade ↗
      </a>
    </p>
  )
}
