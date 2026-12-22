import type { ReactNode } from 'react'
import { AtlasPart } from '../AtlasPart.tsx'
import { useNearbySection } from '../earth/useNearbySection.ts'

// Keep each fragment navigable before its module and data arrive. A jump to
// a method or survey activates the enclosing chapter just like a map jump.
export default function Nearby({
  ids,
  title,
  children,
  first = false,
  className,
  compact = false,
}: {
  ids: readonly [string, ...string[]]
  title: string
  children: ReactNode
  first?: boolean
  className?: string
  compact?: boolean
}) {
  const { active, ref } = useNearbySection({ ids: first ? [...ids, ''] : ids, margin: 640 })
  const pending = (
    <section ref={ref} id={ids[0]} className={className} data-soc-pending={compact ? 'compact' : 'map'}>
      {ids.slice(1).map((id) => (
        <span key={id} id={id} />
      ))}
      <h2>{title}</h2>
      {active && (
        <p className="sub" role="status">
          Loading…
        </p>
      )}
    </section>
  )
  return active ? (
    <AtlasPart title={title} anchor={ids[0]} fallback={pending}>
      {children}
    </AtlasPart>
  ) : (
    pending
  )
}
